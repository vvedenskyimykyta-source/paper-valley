import type { Item } from './store';
import { CUR, SIGN } from './env.ts';
import { at, between, inMonth, lastDay, monthIx, nextYm, plus, today, within, ym, ymOf } from './time.ts';

/** All sums are whole cents. */
export type Src = (kind: string) => Item[];
export type Cat = { id: string; name: string; dir: 'in' | 'out'; group: 'bills' | 'life' | 'in'; budget?: number; hide?: boolean };

export const CATS: Cat[] = [
  { id: 'cat:salary', name: 'Salary', dir: 'in', group: 'in' },
  { id: 'cat:extra', name: 'Other income', dir: 'in', group: 'in' },
  { id: 'cat:rent', name: 'Rent', dir: 'out', group: 'bills' },
  { id: 'cat:bills', name: 'Bills', dir: 'out', group: 'bills' },
  { id: 'cat:family', name: 'Family help', dir: 'out', group: 'bills' },
  { id: 'cat:groceries', name: 'Groceries', dir: 'out', group: 'life' },
  { id: 'cat:eating', name: 'Eating out', dir: 'out', group: 'life' },
  { id: 'cat:transport', name: 'Transport', dir: 'out', group: 'life' },
  { id: 'cat:health', name: 'Health', dir: 'out', group: 'life' },
  { id: 'cat:rest', name: 'The rest of life', dir: 'out', group: 'life' },
];
/** Differences found on Sundays land here, so the balance stays true and the gap stays visible. */
export const GAP = 'cat:gap';

export function cats(src: Src): Cat[] {
  const mine = new Map(src('cat').map((c) => [c.id, c]));
  const base = CATS.map((c) => ({ ...c, ...pick(mine.get(c.id)) }));
  const own = [...mine.values()].filter((c) => !CATS.some((b) => b.id === c.id)).map((c) => ({ id: c.id, name: 'New category', dir: 'out', group: 'life', ...pick(c) }) as Cat);
  return [...base, ...own].filter((c) => !c.hide);
}
const pick = (c?: Item) => { if (!c) return {}; const o: Record<string, any> = {}; for (const k of ['name', 'dir', 'group', 'budget', 'hide']) if (c[k] !== undefined) o[k] = c[k]; return o; };

export const rate = (d: Item) => (d.cur && d.cur !== CUR ? Number(d.fx) || 1 : 1);

/** The rate as units of a currency for one of yours. Banks and search pages often show it the other way round, 0.041 instead of 24.5. */
export const perEuro = (v: number | null, cur: string) => (!v || v <= 0 ? null : CUR === 'EUR' && cur !== 'EUR' && v < 0.2 ? Math.round(1e4 / v) / 1e4 : v);

/* ---------- debts ---------- */
type Anchor = { d: string; b: number };
const anchors = (d: Item): Anchor[] => [...(d.hist ?? [])].sort((a: Anchor, b: Anchor) => a.d.localeCompare(b.d));

/** What is owed at the end of that day, in the debt's own currency. Interest is added on the last day of each month. */
export function owed(d: Item, entries: Item[], day: string): number {
  const h = anchors(d);
  const a = h.filter((x) => x.d <= day).pop() ?? h[0];
  if (!a) return 0;
  if (a.d > day) return a.b;
  let b = a.b;
  const paid = entries.filter((e) => e.debt === d.id && e.done && e.date > a.d && e.date <= day);
  let m = ym(a.d);
  while (m <= ym(day)) {
    b -= paid.filter((e) => ym(e.date) === m).reduce((s, e) => s + e.amount * rate(d), 0);
    b = Math.max(0, b);
    const end = inMonth(m, 31);
    if (end <= day && end > a.d) b += monthInterest(d, b);
    m = nextYm(m);
  }
  return Math.round(b);
}
const monthInterest = (d: Item, b: number) => Math.round((b * (Number(d.apr) || 0)) / 1200);
/** Interest of one month in euros. */
export function interest(d: Item, entries: Item[], m: string): number {
  const h = anchors(d);
  if (!h.length || ym(h[0].d) > m) return 0;
  const end = inMonth(m, 31);
  const before = owed(d, entries, plus(end, -1));
  const last = entries.filter((e) => e.debt === d.id && e.done && e.date === end).reduce((s, e) => s + e.amount * rate(d), 0);
  return Math.round(monthInterest(d, Math.max(0, before - last)) / rate(d));
}
export const owedEur = (d: Item, entries: Item[], day: string) => Math.round(owed(d, entries, day) / rate(d));
export const firstOwed = (d: Item) => Math.max(0, ...anchors(d).map((a) => a.b));

/* ---------- jars and accounts ---------- */
export const saved = (j: Item, entries: Item[], day = '9999') =>
  (j.start ?? 0) + entries.filter((e) => e.jar === j.id && e.done && e.date <= day).reduce((s, e) => s + (e.dir === 'in' ? -e.amount : e.amount), 0);

/** The account an entry moves. Without a named one it is the everyday account of that person. */
export const accountFor = (e: Item, accounts: Item[]) =>
  e.acc ? accounts.find((a) => a.id === e.acc) : everyday(accounts, e.who) ?? accounts[0];
export const everyday = (accounts: Item[], who?: string) => accounts.find((a) => a.who === who && a.main) ?? accounts.find((a) => a.who === who);
export function balance(a: Item, accounts: Item[], entries: Item[], day: string): number {
  return (a.opening ?? 0) + entries.filter((e) => e.done && e.date >= (a.from ?? '0') && e.date <= day && accountFor(e, accounts)?.id === a.id)
    .reduce((s, e) => s + (e.dir === 'in' ? e.amount : -e.amount), 0);
}
/** Someone typed what the bank really shows. In the first days of an account that is its starting sum;
 *  once payments are written down, the difference is money nobody wrote down. */
export function correct(a: Item, accounts: Item[], entries: Item[], day: string, real: number): { opening: number } | { gap: number } | null {
  const d = real - balance(a, accounts, entries, day);
  if (!d) return null;
  const from = a.from ?? day, moved = entries.some((e) => e.done && e.cat !== GAP && e.date <= day && accountFor(e, accounts)?.id === a.id);
  return day <= from || (!moved && day <= plus(from, 7)) ? { opening: (a.opening ?? 0) + d } : { gap: d };
}
export const cash = (accounts: Item[], entries: Item[], day: string) => accounts.reduce((s, a) => s + balance(a, accounts, entries, day), 0);

/* ---------- money that others owe to us ---------- */
export const lentLeft = (l: Item, entries: Item[], day = '9999') =>
  Math.max(0, (l.amount ?? 0) + entries.filter((e) => e.lent === l.id && e.done && e.date <= day).reduce((s, e) => s + (e.dir === 'in' ? -e.amount : e.amount), 0));
/** What should come back in a month. Without a date or a monthly sum it is not counted on. */
function lentDue(l: Item, entries: Item[], m: string, now: string): number {
  const left = lentLeft(l, entries), k = ym(now);
  if (left <= 0 || m < k || (!l.date && !l.monthly)) return 0;
  const from = l.date && ym(l.date) > k ? ym(l.date) : k;
  if (!l.monthly) return m === from ? left : 0;
  if (m < from) return 0;
  const here = entries.some((e) => e.plan === `${l.id}@${k}`) ? 1 : 0;
  return Math.max(0, Math.min(l.monthly, left - l.monthly * Math.max(0, monthIx(m) - monthIx(from) + 12 * (Number(m.slice(0, 4)) - Number(from.slice(0, 4))) - (from === k ? here : 0))));
}

/* ---------- what is coming ---------- */
export type Plan = { key: string; title: string; date: string; amount: number; dir: 'in' | 'out'; cat?: string; who?: string; debt?: string; jar?: string; lent?: string; recur?: string; entry?: string };

/** Everything but debts and jars that is expected in a month and has not happened yet. */
function base(src: Src, m: string, now: string): Plan[] {
  const entries = src('entry');
  const out: Plan[] = [];
  const has = (key: string) => entries.some((e) => e.plan === key);
  for (const r of src('recur')) {
    if (r.from && m < r.from) continue;
    if (r.to && m > r.to) continue;
    if (r.every && r.every > 1 && (((monthIx(m) - monthIx(r.from ?? m)) % r.every) + r.every) % r.every) continue;
    const key = `${r.id}@${m}`;
    if (has(key) || (r.skip ?? []).includes(m) || !r.amount) continue;
    out.push({ key, title: r.title ?? 'Regular payment', date: inMonth(m, r.day ?? 1), amount: r.amount, dir: r.dir, cat: r.cat, who: r.who, recur: r.id });
  }
  for (const l of src('lent')) {
    const key = `${l.id}@${m}`, sum = lentDue(l, entries, m, now);
    if (sum > 0 && !has(key) && !(l.skip ?? []).includes(m)) out.push({ key, title: l.title ?? 'Owed to us', date: inMonth(m, l.date ? Number(l.date.slice(8)) : 28), amount: sum, dir: 'in', lent: l.id, who: l.who });
  }
  for (const e of entries) if (!e.done && ym(e.date) === m) out.push({ key: e.id, title: e.title ?? '', date: e.date, amount: e.amount, dir: e.dir, cat: e.cat, who: e.who, debt: e.debt, jar: e.jar, lent: e.lent, entry: e.id });
  return out;
}
/** Everything expected in a month that has not happened yet. Nothing here is a fact until someone confirms it.
 *  This month shows what you planned; the months ahead show what the money will really allow. */
export function planned(src: Src, m: string, now = today(), sim?: Ahead): Plan[] {
  const entries = src('entry'), k = ym(now), out = base(src, m, now);
  const taken = (id: string, x: Item) => entries.some((e) => e.plan === `${id}@${m}`) || (x.skip ?? []).includes(m);
  const a = sim ?? (m >= k ? ahead(src, {}, now) : undefined);
  for (const d of src('debt')) {
    if (taken(d.id, d) || (d.hist?.[0]?.d && ym(d.hist[0].d) > m)) continue;
    const left = owedEur(d, entries, m === k ? now : inMonth(m, 1)), sum = m > k ? a!.pays[m]?.[d.id] ?? 0 : Math.min(left, (d.payment ?? 0) + (d.extra ?? 0) + (m === k ? a!.handed[d.id] ?? 0 : 0));
    if (sum > 0) out.push({ key: `${d.id}@${m}`, title: d.title ?? 'Debt', date: inMonth(m, d.day ?? 5), amount: sum, dir: 'out', debt: d.id, who: d.who });
  }
  for (const j of src('jar')) {
    if (!j.monthly || j.docked || taken(j.id, j)) continue;
    const sum = m > k ? a!.pays[m]?.[j.id] ?? 0 : Math.min(j.monthly, j.target ? j.target - saved(j, entries) : j.monthly);
    if (sum > 0) out.push({ key: `${j.id}@${m}`, title: j.title ?? 'Jar', date: inMonth(m, j.day ?? 28), amount: sum, dir: 'out', jar: j.id, who: j.who });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount);
}

export type Row = { id: string; name: string; plan: number; fact: number; group: 'in' | 'bills' | 'life' | 'debts' | 'jars' };
/** One month: what came, what went, what is still ahead, what is free. */
export const month = (src: Src, m: string, now = today(), sim?: Ahead) => tally(src, m, planned(src, m, now, sim), now);
function tally(src: Src, m: string, plan: Plan[], now: string) {
  const entries = src('entry').filter((e) => e.done && ym(e.date) === m);
  const over = m < ym(now), list = cats(src), known = new Set(list.map((c) => c.id));
  const plain = (e: { cat?: string; debt?: string; [k: string]: any }) => !e.debt && !e.jar && !e.lent && e.cat !== GAP;
  const net = (e: Item[], dir: 'in' | 'out') => e.reduce((s, x) => s + (x.dir === dir ? x.amount : -x.amount), 0);
  const rows: Row[] = [], ins: Row[] = [];
  const put = (id: string, name: string, dir: 'in' | 'out', group: Row['group'], fact: number, ahead: number, budget?: number) => {
    const full = over ? (budget ?? fact) : Math.max(budget ?? 0, fact + ahead);
    if (full || fact) (dir === 'in' ? ins : rows).push({ id, name, plan: full, fact, group });
  };
  for (const c of list) put(c.id, c.name, c.dir, c.dir === 'in' ? 'in' : c.group === 'bills' ? 'bills' : 'life', net(entries.filter((e) => plain(e) && e.cat === c.id), c.dir), sum(plan.filter((p) => plain(p) && p.cat === c.id && p.dir === c.dir)), c.dir === 'out' ? c.budget : undefined);
  // nothing falls through: what has no category, or a hidden one, still counts
  for (const dir of ['in', 'out'] as const) put('none', 'No category', dir, dir === 'in' ? 'in' : 'life', sum(entries.filter((e) => plain(e) && !known.has(e.cat) && e.dir === dir)), sum(plan.filter((p) => plain(p) && !known.has(p.cat ?? '') && p.dir === dir)));
  const gap = net(entries.filter((e) => e.cat === GAP), 'out');
  put(GAP, 'Not written down', gap < 0 ? 'in' : 'out', gap < 0 ? 'in' : 'life', Math.abs(gap), 0);
  put('lent', 'Given back to us', 'in', 'in', sum(entries.filter((e) => e.lent && e.dir === 'in')), sum(plan.filter((p) => p.lent && p.dir === 'in')));
  put('lentout', 'Lent to others', 'out', 'jars', sum(entries.filter((e) => e.lent && e.dir === 'out')), sum(plan.filter((p) => p.lent && p.dir === 'out')));
  put('debts', 'Debts', 'out', 'debts', net(entries.filter((e) => e.debt), 'out'), sum(plan.filter((p) => p.debt)));
  put('jars', 'Jars', 'out', 'jars', net(entries.filter((e) => e.jar), 'out'), sum(plan.filter((p) => p.jar)));
  const inFact = ins.reduce((s, r) => s + r.fact, 0), inPlan = sum(plan.filter((p) => p.dir === 'in'));
  const outFact = rows.reduce((s, r) => s + r.fact, 0);
  const outAll = rows.reduce((s, r) => s + (over ? r.fact : Math.max(r.plan, r.fact)), 0);
  const inAll = over ? inFact : inFact + inPlan;
  return { entries, plan, rows, ins, inFact, inPlan, inAll, outFact, outAll, outPlan: outAll - outFact, free: inAll - outAll };
}
const sum = (a: { amount?: any; [k: string]: any }[]) => a.reduce((s, x) => s + x.amount, 0);

/** The money on the accounts at the end of every day of a month. The first point is the evening before. */
export function curve(src: Src, m: string, now = today()) {
  const accounts = src('account'), entries = src('entry'), n = lastDay(m), sim = ahead(src, {}, now);
  const mo = month(src, m, now, sim);
  const first = inMonth(m, 1);
  const days: number[] = [];
  const nowIx = ym(now) === m ? Number(now.slice(8)) : m < ym(now) ? n : 0;
  // everyday money that has no date yet is spread over the days that are left
  let loose = 0;
  for (const r of mo.rows) if (r.group === 'bills' || r.group === 'life') loose += Math.max(0, r.plan - r.fact - sum(mo.plan.filter((p) => p.cat === r.id && p.dir === 'out')));
  const perDay = nowIx < n ? loose / (n - nowIx) : 0;
  let b = nowIx === 0 ? sim.cash[nextYm(m, -1)] ?? 0 : cash(accounts, entries, plus(first, -1));
  for (let d = 1; d <= n; d++) {
    const day = inMonth(m, d);
    if (d <= nowIx) b = cash(accounts, entries, day);
    else {
      b -= perDay;
      for (const p of mo.plan) if (p.date === day || (d === nowIx + 1 && p.date < day)) b += p.dir === 'in' ? p.amount : -p.amount;
    }
    days.push(Math.round(b));
  }
  let low = Math.max(0, nowIx - 1);
  for (let i = low; i < n; i++) if (days[i] < days[low]) low = i;
  return { days, nowIx, low };
}

/* ---------- the year ahead ---------- */
/** "What if" is always a difference from the plan of today, in cents a month. So it moves with the budget:
 *  change a salary or a limit and both the plan and the try start from the new numbers. */
export type What = { income?: number; life?: number; extra?: number };
export type Point = { m: string; set: number; debt: number; past: boolean; now?: boolean };
export type Ahead = {
  points: Point[]; nowIx: number; typical: { income: number; life: number; ins: string[]; outs: string[] }; extraPlan: number;
  closed: string | null; byDebt: Record<string, string>; jarsFull: Record<string, string>;
  /** What each debt and jar really gets in a month, and what is on the accounts, in the jars and still owed at its end. */
  pays: Record<string, Record<string, number>>; cash: Record<string, number>; box: Record<string, number>; owe: Record<string, number>; due: Record<string, number>;
  /** What closed debts hand on to the others this month, and by how much a month's plan is bigger than its money. */
  handed: Record<string, number>; short: Record<string, number>;
};
const FAR = 36;
/** Month after month from today. Money that is not there is never spent: the regular payments go first,
 *  then the jars, then the extra for debts. A closed debt hands its payment to the dearest one that is left. */
export function ahead(src: Src, what: What = {}, now = today()): Ahead {
  const entries = src('entry'), accounts = src('account'), jars = src('jar'), k0 = ym(now), y = now.slice(0, 4);
  const debts = src('debt').map((d) => {
    const left = owedEur(d, entries, now), was = firstOwed(d) / rate(d), pay = d.payment ?? 0;
    // a payment as big as the debt itself happens once, it is not a monthly habit that can be handed on
    return { d, left, pay, own: d.extra ?? 0, habit: pay < was * 0.9 ? pay : 0, closed: '' };
  });
  const free = (x: { id: string; skip?: string[]; [k: string]: any }, k: string) => !entries.some((e) => e.plan === `${x.id}@${k}`) && !(x.skip ?? []).includes(k);
  const points: Point[] = [];
  const start = [...accounts.map((a) => a.from as string), ...debts.map((x) => x.d.hist?.[0]?.d as string)].filter(Boolean).sort()[0] ?? now;
  for (let k = `${y}-01`; k < k0; k = nextYm(k)) {
    if (k < ym(start)) continue;
    const end = inMonth(k, 31);
    points.push({ m: k, past: true, set: cash(accounts, entries, end) + jars.reduce((s, j) => s + saved(j, entries, end), 0), debt: debts.reduce((s, x) => s + owedEur(x.d, entries, end), 0) });
  }
  let money = cash(accounts, entries, now), box = jars.reduce((s, j) => s + saved(j, entries, now), 0);
  points.push({ m: k0, past: false, now: true, set: money + box, debt: debts.reduce((s, x) => s + x.left, 0) });
  const out: Ahead = { points, nowIx: points.length - 1, typical: usual(src, now), extraPlan: debts.reduce((s, x) => s + x.own, 0), closed: null, byDebt: {}, jarsFull: {}, pays: {}, cash: {}, box: {}, owe: {}, due: {}, handed: {}, short: {} };
  const less = out.extraPlan ? Math.max(0, 1 + Math.min(0, what.extra ?? 0) / out.extraPlan) : 1;
  const has = new Map(jars.map((j) => [j.id, saved(j, entries, now)]));
  for (let k = k0, i = 0; i < FAR; k = nextYm(k), i++) {
    const mo = tally(src, k, base(src, k, now), now), first = k === k0, paid: Record<string, number> = (out.pays[k] = {});
    const life = mo.rows.filter((r) => r.group === 'life'), lifeFact = life.reduce((s, r) => s + r.fact, 0);
    const rest = mo.rows.filter((r) => r.group !== 'life').reduce((s, r) => s + Math.max(r.plan, r.fact) - r.fact, 0);
    const earned = mo.ins.filter((r) => r.id !== 'lent'), back = mo.ins.filter((r) => r.id === 'lent').reduce((s, r) => s + r.plan - r.fact, 0);
    // of a month that has begun only the part still ahead can change
    const shift = (all: number, fact: number, usual: number, by = 0) => { const left = Math.max(0, all - fact); return Math.max(0, left + (first && usual > 0 ? Math.round(by * Math.min(1, left / usual)) : by)); };
    const income = shift(earned.reduce((s, r) => s + r.plan, 0), earned.reduce((s, r) => s + r.fact, 0), out.typical.income, what.income);
    money += income + back - rest - shift(life.reduce((s, r) => s + Math.max(r.plan, r.fact), 0), lifeFact, out.typical.life, what.life);
    let asked = 0, given = 0;
    const give = (id: string, want: number) => { const v = Math.max(0, Math.min(want, money)); if (v) { money -= v; paid[id] = (paid[id] ?? 0) + v; } return v; };
    const open = debts.filter((x) => x.left > 0 && free(x.d, k)), gone = debts.filter((x) => x.left <= 0);
    out.due[k] = 0;
    for (const x of [...open].sort((a, b) => a.pay - b.pay)) { const want = Math.min(x.left, x.pay), v = give(x.d.id, want); x.left -= v; asked += want; given += v; out.due[k] += v; }
    for (const j of jars) {
      if (!j.monthly || j.docked || !free(j, k)) continue;
      const want = Math.min(j.monthly, j.target ? Math.max(0, j.target - has.get(j.id)!) : Infinity), v = give(j.id, want);
      has.set(j.id, has.get(j.id)! + v); box += v; asked += want; given += v;
    }
    for (const x of open) { const want = Math.min(x.left, Math.round(x.own * less)), v = give(x.d.id, want); x.left -= v; asked += want; given += v; }
    let pool = Math.max(0, what.extra ?? 0) + gone.reduce((s, x) => s + Math.round(x.own * less) + x.habit, 0);
    for (const x of [...open].sort((a, b) => (b.d.apr ?? 0) - (a.d.apr ?? 0) || a.left - b.left)) { const v = give(x.d.id, Math.min(x.left, pool)); x.left -= v; pool -= v; if (first && v) out.handed[x.d.id] = v; }
    if (asked - given > 100 || money < 0) out.short[k] = Math.round(asked - given + Math.max(0, -money));
    for (const x of debts) if (x.left > 0) x.left += Math.round((x.left * (Number(x.d.apr) || 0)) / 1200); else if (!x.closed && !gone.includes(x)) x.closed = k;
    for (const j of jars) if (j.target && has.get(j.id)! >= j.target && !out.jarsFull[j.id]) out.jarsFull[j.id] = k;
    out.cash[k] = Math.round(money); out.box[k] = Math.round(box); out.owe[k] = debts.reduce((s, x) => s + x.left, 0);
    if (k <= `${y}-12`) points.push({ m: k, past: false, set: Math.round(money + box), debt: out.owe[k] });
    for (const id in paid) paid[id] = Math.round(paid[id]);
  }
  if (debts.length && debts.every((x) => x.left <= 0)) out.closed = debts.map((x) => x.closed).sort().pop() || k0;
  out.byDebt = Object.fromEntries(debts.map((x) => [x.d.id, x.closed]));
  return out;
}
/** The base of "What if": the next whole month as the budget stands now, and what it is made of, biggest first. */
function usual(src: Src, now: string) {
  const k = ym(now), next = nextYm(k) <= `${k.slice(0, 4)}-12` ? nextYm(k) : k, mo = tally(src, next, base(src, next, now), now);
  const ins = mo.ins.filter((r) => r.id !== 'lent' && r.plan), outs = mo.rows.filter((r) => r.group === 'life' && r.plan), names = (rows: Row[]) => [...rows].sort((a, b) => b.plan - a.plan).map((r) => r.name);
  return { income: ins.reduce((s, r) => s + r.plan, 0), life: outs.reduce((s, r) => s + r.plan, 0), ins: names(ins), outs: names(outs) };
}

/* ---------- profit and loss ---------- */
export type Line = { id: string; name: string; cells: number[] };
/** What was earned and what it cost. Paying a debt back or filling a jar is not a cost; interest is. */
export function profit(src: Src, who?: string, now = today()) {
  const entries = src('entry'), y = now.slice(0, 4);
  const months: string[] = [];
  for (let k = `${y}-01`; k <= ym(now); k = nextYm(k)) months.push(k);
  const mine = (e: { who?: string; [k: string]: any }) => !who || e.who === who;
  const line = (c: Cat): Line => ({
    id: c.id, name: c.name,
    cells: months.map((m) => {
      const s = entries.filter((e) => e.done && e.cat === c.id && ym(e.date) === m && mine(e)).reduce((t, e) => t + (e.dir === c.dir ? e.amount : -e.amount), 0);
      if (m !== ym(now)) return s;
      const p = base(src, m, now).filter((q) => q.cat === c.id && mine(q)).reduce((t, q) => t + q.amount, 0);
      return c.dir === 'out' && !who ? Math.max(c.budget ?? 0, s + p) : s + p;
    }),
  });
  const list = cats(src);
  const full = (l: Line) => l.cells.some((v) => v);
  const income = list.filter((c) => c.dir === 'in').map(line).filter(full);
  const spent = list.filter((c) => c.dir === 'out').map(line).filter(full);
  const known = new Set(list.map((c) => c.id)), loose = (e: Item) => !e.debt && !e.jar && !e.lent && e.cat !== GAP && !known.has(e.cat);
  for (const dir of ['in', 'out'] as const) {
    const none: Line = { id: 'none', name: 'No category', cells: months.map((m) => entries.filter((e) => e.done && loose(e) && e.dir === dir && ym(e.date) === m && mine(e)).reduce((t, e) => t + e.amount, 0)) };
    // a month's gap is one number: more money than written down is income, less is a cost
    const gap: Line = { id: GAP, name: 'Not written down', cells: months.map((m) => Math.max(0, entries.filter((e) => e.done && e.cat === GAP && ym(e.date) === m && mine(e)).reduce((t, e) => t + (e.dir === dir ? e.amount : -e.amount), 0))) };
    for (const l of [none, gap]) if (full(l)) (dir === 'in' ? income : spent).push(l);
  }
  const debts = src('debt').filter((d) => !who || d.who === who);
  const pct: Line = { id: 'interest', name: 'Interest on debts', cells: months.map((m) => debts.reduce((s, d) => s + interest(d, entries, m), 0)) };
  if (full(pct)) spent.push(pct);
  const add = (ls: Line[]) => months.map((_, i) => ls.reduce((s, l) => s + l.cells[i], 0));
  const earned = add(income), cost = add(spent);
  return { months, income, spent, earned, cost, stayed: earned.map((v, i) => v - cost[i]) };
}

/* ---------- words ---------- */
export const eur = (c: number, cents = false) => {
  const v = Math.abs(c) / 100;
  const s = v.toLocaleString('en-US', cents && c % 100 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 });
  return `${Math.round(c / (cents ? 1 : 100)) < 0 ? '-' : ''}${SIGN}${s}`;
};
export const inCur = (c: number, cur = CUR) => (cur === CUR ? eur(c) : `${Math.round(c / 100).toLocaleString('en-US')} ${cur}`);
export const cents = (s: string): number | null => {
  let t = s.replace(/[^\d.,-]/g, '');
  if (!/\d/.test(t)) return null;
  const c = t.lastIndexOf(','), d = t.lastIndexOf('.');
  const dec = Math.max(c, d);
  if (dec >= 0 && t.length - dec - 1 <= 2) t = t.slice(0, dec).replace(/[.,]/g, '') + '.' + t.slice(dec + 1);
  else t = t.replace(/[.,]/g, '');
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
};
export const daysLeft = (s: string) => between(today(), s);
export { within, ymOf, at };
