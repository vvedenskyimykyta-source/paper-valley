import { ahead, firstOwed, lentLeft, month, owedEur, rate, saved, type Ahead, type Src } from './money.ts';
import { inMonth, today, ym } from './time.ts';

/** The six numbers a budget is judged by, for one month, in cents. */
export type Vitals = { income: number; rent: number; costs: number; due: number; aside: number; debt: number };
type Stops = [number, number][];
export type Sign = { id: 'rent' | 'costs' | 'due' | 'aside' | 'debt' | 'left'; name: string; goal: string; about: string; weight: number; of: (v: Vitals) => number; stops: Stops };

/** Six measures, each with a goal and a weight. Between two stops the points run evenly, so every little bit shows. */
export const SIGNS: Sign[] = [
  { id: 'rent', name: 'Rent', goal: '30% of income or less', about: 'How much of your income the flat takes.', weight: 15, of: (v) => v.rent / v.income, stops: [[0.2, 100], [0.25, 75], [0.3, 50], [0.4, 20], [0.6, 0]] },
  { id: 'costs', name: 'All living costs', goal: '50% of income or less', about: 'Rent, bills, family help and everyday life together.', weight: 20, of: (v) => v.costs / v.income, stops: [[0.4, 100], [0.5, 80], [0.6, 50], [0.8, 20], [1, 0]] },
  { id: 'due', name: 'Debt payments', goal: '25% of income or less', about: 'Regular payments on debts. Extra money you put on top does not lower the score.', weight: 15, of: (v) => v.due / v.income, stops: [[0.15, 100], [0.25, 75], [0.36, 50], [0.5, 20], [0.7, 0]] },
  { id: 'aside', name: 'Cushion', goal: '3 months or more', about: 'How many months the money in your jars would pay for. The flat deposit does not count, you cannot spend it.', weight: 20, of: (v) => v.aside / Math.max(1, v.costs + v.due), stops: [[0, 0], [0.5, 20], [1, 40], [3, 80], [6, 100]] },
  { id: 'debt', name: 'Size of the debt', goal: '12 monthly incomes or less', about: 'Everything you owe against one month of income. It measures the size only, not how dear the debt is.', weight: 15, of: (v) => v.debt / v.income, stops: [[6, 100], [12, 70], [24, 30], [36, 0]] },
  { id: 'left', name: 'What is left', goal: '20% of income or more', about: 'Income without living costs and regular debt payments.', weight: 15, of: (v) => (v.income - v.costs - v.due) / v.income, stops: [[-0.1, 0], [0, 20], [0.1, 50], [0.2, 80], [0.3, 100]] },
];
const points = (x: number, s: Stops) => {
  if (x <= s[0][0]) return s[0][1];
  for (let i = 1; i < s.length; i++) if (x <= s[i][0]) return s[i - 1][1] + ((x - s[i - 1][0]) / (s[i][0] - s[i - 1][0])) * (s[i][1] - s[i - 1][1]);
  return s[s.length - 1][1];
};
export type Health = { score: number; signs: { id: Sign['id']; value: number; points: number }[] };
/** 0 to 100, or nothing while there is no income to compare with. */
export function health(v: Vitals): Health | null {
  if (v.income <= 0) return null;
  const signs = SIGNS.map((s) => ({ id: s.id, value: s.of(v), points: Math.round(points(s.of(v), s.stops)) }));
  return { score: Math.round(SIGNS.reduce((t, s) => t + points(s.of(v), s.stops) * s.weight, 0) / 100), signs };
}
export const word = (n: number) => (n >= 75 ? 'Strong' : n >= 60 ? 'Steady' : n >= 40 ? 'Holding on' : 'Fragile');

export function vitals(src: Src, m: string, now = today(), sim: Ahead = ahead(src, {}, now)): Vitals {
  const mo = month(src, m, now, sim), k = ym(now), entries = src('entry'), debts = src('debt'), end = inMonth(m, 31);
  const size = (r: { plan: number; fact: number }) => (m < k ? r.fact : Math.max(r.plan, r.fact));
  const cost = mo.rows.filter((r) => r.group === 'bills' || r.group === 'life');
  // what was paid this month up to the regular sum, and what is still to be paid of it
  const due = m > k ? sim.due[m] ?? 0 : debts.reduce((s, d) => {
    const paid = entries.filter((e) => e.done && e.debt === d.id && ym(e.date) === m).reduce((t, e) => t + e.amount, 0), plan = mo.plan.some((p) => p.debt === d.id);
    return s + Math.min(d.payment ?? 0, paid + (plan ? owedEur(d, entries, now) : 0));
  }, 0);
  return {
    income: mo.ins.filter((r) => r.id !== 'lent' && r.id !== 'cat:gap').reduce((s, r) => s + size(r), 0),
    rent: mo.rows.filter((r) => r.id === 'cat:rent').reduce((s, r) => s + size(r), 0),
    costs: cost.reduce((s, r) => s + size(r), 0), due,
    aside: m > k ? sim.box[m] ?? 0 : src('jar').reduce((s, j) => s + saved(j, entries, m < k ? end : now), 0),
    debt: m > k ? sim.owe[m] ?? 0 : debts.reduce((s, d) => s + owedEur(d, entries, m < k ? end : now), 0),
  };
}

/** Something that would help. The numbers are ready, the words are on the screen. */
export type Advice = { id: string; n: Record<string, number>; t?: Record<string, string>; fix?: (v: Vitals) => Vitals; pay?: { debt: string; sum: number } };
export function advice(src: Src, m: string, v: Vitals, now = today(), sim: Ahead = ahead(src, {}, now)): Advice[] {
  const out: Advice[] = [], entries = src('entry'), k = ym(now), short = sim.short[m] ?? 0, mo = month(src, m, now, sim);
  const debts = src('debt').map((d) => ({ d, left: m > k ? 0 : owedEur(d, entries, now) }));
  if (short > 0) {
    const big = debts.filter((x) => x.left > 0 && (x.d.payment ?? 0) >= (firstOwed(x.d) / rate(x.d)) * 0.9).map((x) => ({ ...x, can: sim.pays[m]?.[x.d.id] ?? 0 })).filter((x) => x.can < Math.min(x.left, x.d.payment)).sort((a, b) => b.left - a.left)[0];
    out.push({ id: 'short', n: { short, ...(big ? { now: Math.floor(big.can / 100) * 100, all: Math.min(big.left, big.d.payment) } : {}) }, t: big ? { name: big.d.title, m: sim.byDebt[big.d.id] } : undefined, fix: (x) => ({ ...x, due: Math.max(0, x.due - short) }), pay: big && big.can > 0 ? { debt: big.d.id, sum: Math.floor(big.can / 100) * 100 } : undefined });
  }
  const dear = src('debt').filter((d) => (d.apr ?? 0) >= 15 && owedEur(d, entries, now) > 0).sort((a, b) => b.apr - a.apr)[0];
  if (dear) out.push({ id: 'dear', n: { apr: dear.apr, month: Math.round((owedEur(dear, entries, now) * dear.apr) / 1200), save: Math.round(dear.apr * 100), jars: src('jar').filter((j) => !j.docked).reduce((s, j) => s + (j.monthly ?? 0), 0) }, t: { name: dear.title } });
  if (v.costs > v.income * 0.5) {
    const cut = Math.max(5000, Math.round(((v.costs - v.rent) * 0.1) / 5000) * 5000), top = mo.rows.filter((r) => (r.group === 'life' || r.group === 'bills') && r.id !== 'cat:rent').sort((a, b) => b.plan - a.plan).slice(0, 3);
    out.push({ id: 'costs', n: { cut, share: Math.round((v.costs / v.income) * 100), need: Math.round(v.costs - v.income * 0.5) }, t: { top: top.map((r) => r.name).join(', ') }, fix: (x) => ({ ...x, costs: x.costs - cut }) });
  }
  if ((v.income - v.costs - v.due) / v.income < 0.2) out.push({ id: 'income', n: { more: 50000 }, fix: (x) => ({ ...x, income: x.income + 50000 }) });
  if (v.aside < v.costs + v.due) {
    const one = v.costs, monthly = src('jar').filter((j) => !j.docked).reduce((s, j) => s + (j.monthly ?? 0), 0);
    out.push({ id: 'aside', n: { days: Math.floor((v.aside / Math.max(1, v.costs + v.due)) * 30), one, months: monthly ? Math.ceil(Math.max(0, one - v.aside) / monthly) : 0, monthly }, fix: (x) => ({ ...x, aside: Math.max(x.aside, one) }) });
  }
  // the plan knows nothing about what the goals cost
  const goals = src('goal').filter((g) => (!g.status || g.status === 'active') && g.cost && g.sphere !== 'money' && !g.follows);
  const total = goals.reduce((s, g) => s + g.cost, 0);
  if (total) { const next = [...goals].filter((g) => g.cost >= total * 0.1).sort((a, b) => a.month - b.month)[0]; out.push({ id: 'goals', n: { total, one: next?.cost ?? 0, month: next?.month ?? 0 }, t: next ? { name: next.title } : undefined }); }
  const back = src('lent').filter((l) => !l.date && !l.monthly && !l.locked).reduce((s, l) => s + lentLeft(l, entries), 0);
  if (back > 0) out.push({ id: 'back', n: { back } });
  return out;
}
