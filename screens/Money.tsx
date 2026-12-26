'use client';
import { CUR, SIGN } from '@/lib/env';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CaretLeft, CaretRight, DownloadSimple, Plus, Trash } from '@phosphor-icons/react';
import { ahead, balance, cats, correct, curve, eur, everyday, firstOwed, GAP, inCur, lentLeft, month, owed, owedEur, perEuro, planned, profit, saved, type Plan, type Row as Line } from '@/lib/money';
import { act, add, all, drop, get, set, type Item } from '@/lib/store';
import { inMonth, lastDay, MON, MONTHS, monthIx, nextYm, short, thisYear, today, ym } from '@/lib/year';
import { A, Av, Bar, Chips, Choose, Close, cut, DatePick, Modal, monthName, nameOf, nextWho, Num, path, person, Row, Sum, useWidth, type Who } from '@/ui/kit';
import { Edit, L, T, W } from '@/ui/words';
import { AddEntry } from './Add';
import { More } from './Goals';
import { BudgetHealth } from './Health';
import { started } from './Year';

const TABS = [['/money', 'Month'], ['/money/profit', 'Profit and loss'], ['/money/year', 'Year ahead'], ['/money/debts', 'Debts and savings']] as const;
export function Tabs({ on }: { on: string }) {
  const bar = useRef<HTMLElement>(null);
  useEffect(() => { const t = bar.current?.querySelector<HTMLElement>('.on'); if (t && bar.current) bar.current.scrollLeft = t.offsetLeft - 60; }, []);
  return <nav className="mtabs" ref={bar} aria-label={L('Money')}>{TABS.map(([to, t]) => <A key={to} to={to} className={to === on ? 'on' : ''}><W>{t}</W></A>)}</nav>;
}
const COLOR = { in: '#2c9a5d', bills: '#1b7fa6', life: '#ff8fb0', debts: '#ffc83d', jars: '#2c9a5d' } as const;
export const catList = (dir: 'in' | 'out'): [string, string][] => cats(all).filter((c) => c.dir === dir).map((c) => [c.id, c.name]);
export const catName = (e: { cat?: string; debt?: string; jar?: string; [k: string]: any }) => (e.debt ? L('Debt payment') : e.jar ? L('Jar') : e.lent ? L(e.dir === 'in' ? 'Given back' : 'Lent') : e.cat === GAP ? L('Not written down') : cats(all).find((c) => c.id === e.cat)?.name ?? L('No category'));

/** The plan becomes a fact, with the real sum and date. */
export function confirm(p: Plan, amount = p.amount) {
  act('It happened, written down', () => {
    if (p.entry) set(p.entry, { done: true, amount });
    else add('entry', { title: p.title, date: p.date > today() ? today() : p.date, amount, dir: p.dir, cat: p.cat, who: p.who ?? 'a', debt: p.debt, jar: p.jar, lent: p.lent, recur: p.recur, plan: p.key, done: true });
  });
}
export function skip(p: Plan) {
  act('Skipped this time', () => {
    if (p.entry) return drop(p.entry);
    const id = p.key.split('@')[0], m = p.key.split('@')[1];
    set(id, { skip: [...(get(id)?.skip ?? []), m] });
  });
}

export default function Money() {
  const [m, setM] = useState(ym(today()));
  const [sheet, setSheet] = useState<null | 'add' | 'plan' | 'all'>(null);
  if (!started()) return <Start />;
  const mo = month(all, m), y = `${thisYear}`;
  return (
    <main className="page sea">
      <div className="mhead">
        <h1 className="f gap6">{MONTHS[monthIx(m)]}<button className="ico" aria-label={L('Month before')} disabled={m <= `${y}-01`} onClick={() => setM(nextYm(m, -1))}><CaretLeft size={28} weight="bold" /></button><button className="ico" aria-label={L('Month after')} disabled={m >= `${y}-12`} onClick={() => setM(nextYm(m))}><CaretRight size={28} weight="bold" /></button></h1>
        <div className="f sb wrap gap10"><Tabs on="/money" /><div className="f gap10 wrap"><A to="/money/import" className="btn w"><DownloadSimple size={18} weight="bold" /><W>Import statement</W></A><button className="btn co" onClick={() => setSheet('add')}><Plus size={18} weight="bold" /><W>Add</W></button></div></div>
      </div>
      <div className="mgrid">
        <section className="sheet pad free">
          <div className="f wrap" style={{ gap: '10px 44px', alignItems: 'flex-end' }}>
            <div><T className="sb6 mu" as="div">Free this month</T><div className={`gl n huge ${mo.free < 0 ? 'rd' : ''}`}>{eur(mo.free)}</div>{mo.free < 0 && m >= ym(today()) && <div className="mu sm">{L('{n} with what is on the accounts', { n: eur(curve(all, m).days.at(-1) ?? 0) })}</div>}</div>
            <div><T className="sb6 mu" as="div">In</T><div className="n b big25">{eur(mo.inAll)}</div><div className="mu sm">{L('{a} is here, {b} is coming', { a: eur(mo.inFact), b: eur(mo.inPlan) })}</div></div>
            <div><T className="sb6 mu" as="div">Out</T><div className="n b big25">{eur(mo.outAll)}</div><div className="mu sm">{L('{a} spent, {b} still planned', { a: eur(mo.outFact), b: eur(mo.outPlan) })}</div></div>
          </div>
          <Flow m={m} />
        </section>
        <Happened plans={mo.plan} />
        <BudgetHealth m={m} setM={setM} />
        <section className="sheet pad planfact"><div className="f sb"><T as="h2">Plan and fact</T><button className="link" onClick={() => setSheet('plan')}><W>Change the plan</W></button></div>
          <div style={{ marginTop: 12 }}>
            {mo.ins.length > 0 && <><Part t="Comes in" fact={mo.inFact} plan={mo.inAll} />{mo.ins.map((r) => <PlanLine key={r.id} r={r} />)}</>}
            {mo.rows.length > 0 && <><Part t="Goes out" fact={mo.outFact} plan={mo.outAll} />{mo.rows.map((r) => <PlanLine key={r.id} r={r} />)}</>}
            {mo.rows.length === 0 && <T as="p" className="mu">No plan yet. Say how much you want to spend on food, transport and the rest, and see how it goes.</T>}</div>
        </section>
        <section className="sheet pad latest"><div className="f sb"><T as="h2">Latest entries</T>{mo.entries.length > 5 && <button className="link" onClick={() => setSheet('all')}>{L('See all {n}', { n: mo.entries.length })}</button>}</div>
          <Entries list={byDate(mo.entries).slice(0, 5)} />
        </section>
        <Accounts />
      </div>
      {sheet === 'add' && <AddEntry close={() => setSheet(null)} m={m} />}
      {sheet === 'plan' && <PlanSheet close={() => setSheet(null)} />}
      {sheet === 'all' && <Modal label={L('All entries')} close={() => setSheet(null)} className="wide2"><div className="f sb"><h2>{MONTHS[monthIx(m)]}</h2><Close onClick={() => setSheet(null)} /></div><Entries list={byDate(mo.entries)} /></Modal>}
    </main>
  );
}
const Part = ({ t, fact, plan }: { t: string; fact: number; plan: number }) => <div className="part f sb n"><T as="h4">{t}</T><span><b>{eur(fact)}</b> <span className="mu">{L('of {n}', { n: eur(plan) })}</span></span></div>;
function PlanLine({ r }: { r: Line }) {
  const own = r.id.startsWith('cat:') && r.id !== GAP, over = r.group !== 'in' && r.fact > r.plan;
  return (
    <div className="pf n"><span className="sb6">{own ? <CatName id={r.id} name={r.name} /> : r.id === 'lent' ? <A to="/money/debts#owed" className="gr">{L(r.name)}</A> : L(r.name)}</span>
      <Bar p={r.plan ? (r.fact / r.plan) * 100 : 0} c={over ? '#d9432a' : COLOR[r.group]} h={16} /><span className="r"><b>{eur(r.fact)}</b> <span className="mu">{L('of {n}', { n: eur(r.plan) })}</span></span>
      {r.id === GAP && <T as="span" className="mu sm why">Your bank showed another sum than the hub. This is the difference nobody wrote down.</T>}</div>
  );
}
const byDate = (e: Item[]) => [...e].sort((a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at));
const CatName = ({ id, name }: { id: string; name: string }) => <Edit v={name} set={(t) => t && act('Category renamed', () => set(id, { name: t }, 'cat'))} />;

function Flow({ m }: { m: string }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const { days, nowIx, low } = curve(all, m);
  const H = 190, max = Math.max(...days, 0), min = Math.min(0, ...days), a = path(days, w, H, min * 1.05, max * 1.08 || 1);
  const cx = nowIx ? a.X(nowIx - 1) : 0, n = days.length;
  const show = at;
  const Mark = ({ i, c, t }: { i: number; c: string; t: string }) => <div className="mark" style={{ left: `clamp(60px, ${a.X(i)}px, ${w - 60}px)`, top: Math.max(-14, a.Y(days[i]) - 44), color: c === '#fbe3dd' ? '#123b3a' : '#fff', background: c }}>{t}</div>;
  return (
    <div className="flow" ref={ref} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))))); }} onPointerLeave={() => setAt(null)}>
      {w > 0 && <svg width={w} height={H + 26} role="img" aria-label={L('Money on the accounts, day by day')}>
        <path d={a.fill} fill="#b9dfe9" /><clipPath id="past"><rect width={cx} height={H + 2} /></clipPath><path d={a.fill} fill="#1b7fa6" clipPath="url(#past)" />
        {min < 0 && <line x1="0" x2={w} y1={a.Y(0)} y2={a.Y(0)} stroke="#c0391f" strokeWidth="2" />}
        {nowIx > 0 && nowIx <= n && <rect x={cx - 1} width="2" height={H} fill="#123b3a" />}
        <circle cx={a.X(low)} cy={a.Y(days[low])} r="6" fill="#d9432a" stroke="#fffdf8" strokeWidth="2" />
        {show !== null && <><rect x={a.X(show) - 1} width="2" height={H} fill="#123b3a" opacity=".45" /><circle cx={a.X(show)} cy={a.Y(days[show])} r="6" fill="#123b3a" stroke="#fffdf8" strokeWidth="2" /></>}
        {[1, 5, 10, 15, 20, 25, lastDay(m)].map((d) => <text key={d} x={Math.min(w - 16, Math.max(0, a.X(d - 1) - 6))} y={H + 20} className="ax">{d}</text>)}
      </svg>}
      {w > 0 && (show !== null ? <Mark i={show} c="#123b3a" t={`${short(inMonth(m, show + 1))}, ${eur(days[show])}`} /> : <Mark i={low} c={days[low] < 0 ? '#c0391f' : '#fbe3dd'} t={L('{n}, lowest day', { n: eur(days[low]) })} />)}
    </div>
  );
}
function Happened({ plans }: { plans: Plan[] }) {
  const [amounts, setA] = useState<Record<string, number>>({});
  const [more, setMore] = useState(false);
  const list = more ? plans : plans.slice(0, 3), t = today();
  return (
    <section className="sheet pad sun happened"><T as="h2">Did these happen?</T>
      {plans.length === 0 ? <T as="p">Everything planned for this month is written down.</T> : <T as="p">One tap and the plan becomes a fact.</T>}
      <div className={more ? 'scroll' : ''}>{list.map((p) => (
        <div key={p.key} className="hap f"><div className="grow"><h4>{p.title}</h4><div className="mu sm">{p.date > t ? L('Expected {d}', { d: short(p.date) }) : L('Planned for {d}', { d: short(p.date) })}</div></div>
          <Sum className="b" v={amounts[p.key] ?? p.amount} sign={p.dir === 'in'} set={(c) => setA({ ...amounts, [p.key]: c })} />
          <button className={`btn s ${p.date > t ? 'o' : ''}`} onClick={() => confirm(p, amounts[p.key] ?? p.amount)}>{p.date > t ? <W>Early</W> : <W>Confirm</W>}</button><More list={[[L('Skip it this time'), () => skip(p)]]} /></div>
      ))}</div>
      {plans.length > 3 && !more ? <button className="link ink" onClick={() => setMore(true)}>{L('See all {n}', { n: plans.length })}</button> : plans.length > 0 && <div className="sb6 sm" style={{ marginTop: 14 }}>{L('Another amount? Tap the number.')}</div>}
    </section>
  );
}
export function Entries({ list }: { list: Item[] }) {
  if (!list.length) return <T as="p" className="mu" style={{ marginTop: 12 }}>Nothing is written down yet.</T>;
  const save = (e: Item, p: Record<string, any>) => act('Entry saved', () => set(e.id, p));
  return <div style={{ marginTop: 8 }}>{list.map((e) => (
    <div key={e.id} className="line ent n">
      <span className="mu date"><DatePick v={e.date} set={(d) => d && save(e, { date: d })} /></span><Av w={e.who} x onClick={() => save(e, { who: e.who === 'a' ? 'b' : 'a' })} />
      <Edit className="sb6 grow" v={e.title} show={e.title || catName(e)} set={(t) => save(e, { title: t || null })} />
      <span className="catc">{e.debt || e.jar || e.lent || e.cat === GAP ? <span className="chip s">{catName(e)}</span> : <Choose v={e.cat} set={(v) => save(e, { cat: v })} ph={L('No category')} list={catList(e.dir)} />}</span>
      <Sum className={`b sumc ${e.dir === 'in' ? 'gr' : ''}`} v={e.amount} sign={e.dir === 'in'} set={(c) => (c ? save(e, { amount: Math.abs(c) }) : undefined)} />
      <button className="ico small" aria-label={L('Remove')} onClick={() => act('Entry removed', () => drop(e.id))}><Trash size={17} weight="bold" color="#4b6968" /></button>
    </div>))}</div>;
}
function Accounts() {
  const acc = all('account'), e = all('entry'), t = today();
  const total = acc.reduce((s, a) => s + balance(a, acc, e, t), 0), several = (w?: string) => acc.filter((a) => a.who === w).length > 1;
  return (
    <section className="sheet pad accs"><div className="f sb wrap"><h2><W>On the accounts today</W> <span className="n">{eur(total)}</span></h2><button className="link" onClick={() => act('Account added', () => add('account', { title: L('New account'), who: acc.length % 2 ? 'b' : 'a', opening: 0, from: t }))}><Plus size={17} weight="bold" /><W>Account</W></button></div>
      <div className="accl">{acc.map((a) => <div key={a.id} className="f gap10"><Av w={a.who} x onClick={() => act('Changed', () => set(a.id, { who: a.who === 'a' ? 'b' : 'a' }))} /><div className="grow"><Edit className="sb6" v={a.title} show={a.title || nameOf(a.who)} set={(x) => act('Saved', () => set(a.id, { title: x || null }))} /><div className="f"><div className="gl n" style={{ fontSize: 28 }}><Sum v={balance(a, acc, e, t)} set={(c) => act('The balance is true again', () => trueSum(a, c))} /></div>{several(a.who) && everyday(acc, a.who)?.id === a.id && <span className="chip s every">{L('everyday')}</span>}</div></div><More list={[[L('Use it every day'), () => act('Payments go through this account now', () => acc.filter((x) => x.who === a.who).forEach((x) => set(x.id, { main: x.id === a.id ? true : null }))), several(a.who) && everyday(acc, a.who)?.id !== a.id], [L('Remove'), () => act('Account removed', () => drop(a.id))]]} /></div>)}</div>
      <T as="p" className="mu sm">If a number is off, type the real one. At first it is simply the starting sum. Later the difference goes to one line, Not written down.</T></section>
  );
}

/** The bank is right: the starting sum changes, or the gap becomes one honest line. */
export function trueSum(a: Item, real: number) {
  const t = today(), c = correct(a, all('account'), all('entry'), t, real);
  if (!c) return;
  if ('opening' in c) set(a.id, { opening: c.opening });
  else add('entry', { title: L('Not written down'), date: t, amount: Math.abs(c.gap), dir: c.gap > 0 ? 'in' : 'out', cat: GAP, who: a.who, acc: a.id, done: true });
}

/* ---------- regular payments and limits ---------- */
function PlanSheet({ close }: { close: () => void }) {
  const rec = all('recur'), list = cats(all);
  const save = (id: string, p: Record<string, any>, k?: string) => act('Plan saved', () => set(id, p, k));
  const more = (dir: 'in' | 'out') => act('Added', () => add('recur', { title: dir === 'in' ? L('New income') : L('New payment'), dir, amount: 0, cat: dir === 'in' ? 'cat:salary' : 'cat:bills', who: 'a', day: 1, from: ym(today()) }));
  const Rec = (r: Item) => (
    <div key={r.id} className="line ent n"><Av w={r.who} x onClick={() => save(r.id, { who: r.who === 'a' ? 'b' : 'a' })} /><Edit className="sb6 grow" v={r.title} set={(t) => t && save(r.id, { title: t })} />
      <span className="catc"><Choose v={r.cat} set={(v) => save(r.id, { cat: v })} list={catList(r.dir)} /></span>
      <span className="mu sm day">{L('day')} <Num v={r.day ?? 1} set={(n) => save(r.id, { day: Math.max(1, Math.min(31, Math.round(n ?? 1))) })} /></span>
      <Choose v={String(r.every ?? 1)} set={(v) => save(r.id, { every: v === '1' ? null : Number(v), ...(v === '1' ? {} : { from: r.from ?? ym(today()) }) })} list={[['1', L('monthly')], ['3', L('every 3 months')], ['12', L('yearly')]]} />
      <Sum className="b sumc" v={r.amount} set={(c) => save(r.id, { amount: Math.abs(c) })} /><More list={[[L('Stop after this month'), () => save(r.id, { to: ym(today()) })], [L('Remove'), () => act('Removed', () => drop(r.id))]]} /></div>);
  return (
    <Modal close={close} label={L('The plan')} className="wide2">
      <div className="f sb"><T as="h2">The plan</T><Close onClick={close} /></div><T as="p" className="mu">What repeats by itself, and how much you want to spend on the rest. Tap anything to change it.</T>
      <div className="f sb" style={{ marginTop: 20 }}><T as="h3">Comes in</T><button className="link" onClick={() => more('in')}><Plus size={17} weight="bold" /><W>Income</W></button></div>{rec.filter((r) => r.dir === 'in').map(Rec)}
      <div className="f sb" style={{ marginTop: 20 }}><T as="h3">Goes out by itself</T><button className="link" onClick={() => more('out')}><Plus size={17} weight="bold" /><W>Payment</W></button></div>{rec.filter((r) => r.dir === 'out').map(Rec)}
      <div className="f sb" style={{ marginTop: 20 }}><T as="h3">Limits for a month</T><button className="link" onClick={() => act('Category added', () => add('cat', { name: L('New category'), dir: 'out', group: 'life' }))}><Plus size={17} weight="bold" /><W>Category</W></button></div>
      {list.map((c) => <div key={c.id} className="line n"><i className="stick" style={{ background: c.dir === 'in' ? '#2c9a5d' : COLOR[c.group as 'bills'] }} /><span className="sb6 grow"><CatName id={c.id} name={c.name} /></span>{c.dir === 'out' ? <><Choose v={c.group} set={(v) => save(c.id, { group: v }, 'cat')} list={[['bills', L('Bills')], ['life', L('Life')]]} /><Sum className="b sumc" v={c.budget} zero={L('no limit')} set={(n) => save(c.id, { budget: Math.abs(n) || null }, 'cat')} /></> : <span className="mu sm">{L('Income')}</span>}<More list={[[L('Hide'), () => save(c.id, { hide: true }, 'cat')]]} /></div>)}
    </Modal>
  );
}

/* ---------- the first time ---------- */
function Start() {
  const [v, setV] = useState<Record<string, number>>({});
  const box = (k: string, l: string) => <div className="q1"><div className="sm sb6 mu">{l}</div><div className="inp n"><Sum v={v[k]} set={(c) => setV({ ...v, [k]: Math.abs(c) })} /></div></div>;
  const a = person('a').name, b = person('b').name, any = Object.values(v).some(Boolean);
  const save = () => act('Your month is ready', () => {
    const d = today(), m = ym(d);
    for (const w of ['a', 'b'] as const) {
      add('account', { title: person(w).name, who: w, opening: v[`acc${w}`] ?? 0, from: d });
      if (v[`in${w}`]) add('recur', { title: `${L('Salary')}, ${person(w).name}`, dir: 'in', amount: v[`in${w}`], cat: 'cat:salary', who: w, day: 28, from: m });
    }
    if (v.rent) add('recur', { title: L('Rent'), dir: 'out', amount: v.rent, cat: 'cat:rent', who: 'a', day: 1, from: m });
    if (v.rest) add('recur', { title: L('Bills'), dir: 'out', amount: v.rest, cat: 'cat:bills', who: 'a', day: 5, from: m });
  });
  const Q = (n: number, t: string, s: string, f: ReactNode) => <div className="q3"><span className="gl num">{n}</span><div className="grow"><T as="h4">{t}</T><T as="div" className="mu">{s}</T></div>{f}</div>;
  return (
    <main className="page sea"><div className="mhead"><h1>{MONTHS[monthIx(today())]}</h1><Tabs on="/money" /></div>
      <div className="mgrid start"><section className="sheet pad qs"><T as="h2">Three questions and the hub can count</T><T as="p" className="mu">Round numbers are fine. You can fix everything later.</T>
        {Q(1, 'What is on your accounts today?', 'All accounts together, both of you', <>{box('acca', a)}{box('accb', b)}</>)}
        {Q(2, 'What comes in every month?', 'Salary and anything regular', <>{box('ina', a)}{box('inb', b)}</>)}
        {Q(3, 'What goes out without asking?', 'Rent, bills and subscriptions. Debts come later', <>{box('rent', L('Rent'))}{box('rest', L('Everything else'))}</>)}
        <div className="f sb wrap gap10" style={{ marginTop: 20 }}><A to="/money/import" className="link"><DownloadSimple size={18} weight="bold" /><W>Or start from a bank statement</W></A><button className="btn co" disabled={!any} onClick={save}><W>Show our month</W></button></div></section>
        <div className="f c gap20"><section className="sheet pad sun"><T as="h2">What you get</T><T as="p">How much is free this month, the lowest day before the next salary, and the month the last debt closes.</T></section>
          <section className="sheet pad"><T as="h2">How it stays true</T><T as="p" className="mu">Regular payments appear by themselves and wait for one tap. The rest you add on the phone, or once a month from a statement.</T></section></div></div></main>
  );
}

/* ================= profit and loss ================= */
export function Profit() {
  const [who, setWho] = useState<'all' | Who>('all');
  const [cell, setCell] = useState<{ id: string; m: string; name: string } | null>(null);
  const p = profit(all, who === 'all' ? undefined : who), sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
  const max = Math.max(1, ...p.earned, ...p.cost), stay = sum(p.stayed), inc = sum(p.earned), last = p.months.length - 1;
  const cols = { gridTemplateColumns: `minmax(150px,1.4fr) repeat(${p.months.length}, minmax(82px,1fr)) minmax(92px,1fr)` };
  // the same month as money that moves: why the free sum is another number
  const mo = month(all, p.months[last]), of = (id: string) => [...mo.ins, ...mo.rows].filter((r) => r.id === id).reduce((s, r) => s + Math.max(r.plan, r.fact), 0);
  const bridge: [string, number][] = [['What stayed', p.stayed[last]], ['Interest, it is inside the payments', p.spent.find((l) => l.id === 'interest')?.cells[last] ?? 0], ['Debt payments', -of('debts')], ['Into jars', -of('jars')], ['Given back to us', of('lent')], ['Lent to others', -of('lentout')]];
  const line = (l: { id: string; name: string; cells: number[] }) => <div key={l.id} className="tr" style={cols}><span>{l.id.startsWith('cat:') && l.id !== GAP ? <CatName id={l.id} name={l.name} /> : L(l.name)}</span>{l.cells.map((v, i) => <button key={i} disabled={!v || l.id === 'interest'} onClick={() => setCell({ id: l.id, m: p.months[i], name: l.name })}>{eur(v)}</button>)}<b>{eur(sum(l.cells))}</b></div>;
  const total = (n: string, a: number[], cls: string, sign?: boolean) => <div className={`tr total ${cls}`} style={cols}><T>{n}</T>{a.map((v, i) => <span key={i}>{sign && v > 0 ? '+' : ''}{eur(v)}</span>)}<b>{sign && sum(a) > 0 ? '+' : ''}{eur(sum(a))}</b></div>;
  return (
    <main className="page sea"><div className="mhead"><T as="h1">What the year really costs</T><div className="f sb wrap gap10"><Tabs on="/money/profit" /><Chips paper v={who} set={setWho} list={[['all', L('Both')], ['a', person('a').name], ['b', person('b').name]]} /></div></div>
      <div className="pgrid2">
        <section className="sheet pad"><div className="f sb wrap"><T as="h2">Earned and spent</T><div className="keys"><span><i style={{ background: '#2c9a5d' }} />{L('Earned')}</span><span><i style={{ background: '#ff8fb0' }} />{L('Spent')}</span></div></div>
          <div className="bars">{p.months.map((m, i) => <div key={m}><div className={`n sm b ${p.stayed[i] < 0 ? 'rd' : 'gr'}`}>{p.stayed[i] > 0 ? '+' : ''}{eur(p.stayed[i])}</div><div className="pair"><b style={{ height: `${(p.earned[i] / max) * 128}px`, background: '#2c9a5d' }} title={eur(p.earned[i])} /><b style={{ height: `${(p.cost[i] / max) * 128}px`, background: '#ff8fb0' }} title={eur(p.cost[i])} /></div><span className="sm sb6">{MON[monthIx(m)]}</span></div>)}</div></section>
        <section className="sheet pad sun"><div className={`gl n ${stay < 0 ? 'rd' : ''}`} style={{ fontSize: 46 }}>{eur(stay)}</div><div className="sb6" style={{ fontSize: 17 }}>{L('will have stayed with you by the end of {m}', { m: MONTHS[monthIx(p.months[last])] })}</div>
          {inc > 0 && <p style={{ marginTop: 14 }}>{L('Out of every {c}100 you earned you kept {c}{n}.', { c: SIGN, n: Math.round((stay / inc) * 100) })}</p>}<T as="p" style={{ marginTop: 8 }}>Paying back a debt or filling a jar is not a cost, so it is not in this table. The interest is.</T></section>
      </div>
      <section className="sheet table n"><div><div className="tr hd" style={cols}><span />{p.months.map((m, i) => <span key={m}>{MON[monthIx(m)]}{i === last ? ` ${L('plan')}` : ''}</span>)}<span>{L('So far')}</span></div>
        {p.income.map(line)}{total('Earned', p.earned, 'in')}{p.spent.map(line)}{total('Spent', p.cost, 'out')}{total('What stayed', p.stayed, 'end', true)}</div></section>
      {who === 'all' && <section className="sheet pad bridge n"><div><T as="h2">Why the month shows another number</T><T as="p" className="mu">Profit and loss counts what you earned and what it cost. The month counts all money that moves, so debt payments and jars are in it too.</T></div>
        <div>{bridge.filter(([, v], i) => !i || v).map(([t, v], i) => <div key={t} className="row"><span>{L(t)}</span><b>{i && v > 0 ? '+' : ''}{eur(v)}</b></div>)}<div className="row sumr"><A to="/money"><b>{L('Free in {m}', { m: MONTHS[monthIx(p.months[last])] })}</b></A><b className={mo.free < 0 ? 'rd' : 'gr'}>{eur(mo.free)}</b></div></div></section>}
      {cell && <Modal close={() => setCell(null)} label={cell.name} className="wide2"><div className="f sb"><h2>{cell.name}, {MONTHS[monthIx(cell.m)]}</h2><Close onClick={() => setCell(null)} /></div><Entries list={byDate(all('entry').filter((e) => e.done && (cell.id === 'none' ? !e.debt && !e.jar && !e.lent && e.cat !== GAP && !cats(all).some((c) => c.id === e.cat) : e.cat === cell.id) && ym(e.date) === cell.m && (who === 'all' || e.who === who)))} />
        {planned(all, cell.m).filter((q) => q.cat === cell.id).map((q) => <div key={q.key} className="line mu"><span className="grow">{q.title}, {L('planned for {d}', { d: short(q.date) })}</span><b className="n">{eur(q.amount)}</b></div>)}</Modal>}
    </main>
  );
}

/* ================= the year ahead ================= */
export function Ahead() {
  const [w, setW] = useState<{ income?: number; life?: number; extra?: number }>({});
  const base = ahead(all), a = Object.keys(w).length ? ahead(all, w) : base;
  const [ref, W0] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const H = 290, set1 = a.points.map((p) => p.set), debt = a.points.map((p) => p.debt), n = a.points.length;
  const name = (i: number) => (a.points[i].now ? L('Today') : MON[monthIx(a.points[i].m)]);
  const max = Math.max(1, ...set1, ...debt) * 1.1, min = Math.min(0, ...set1) * 1.1;
  const s = path(set1, W0, H, min, max), d = path(debt, W0, H, min, max), cx = s.X(Math.max(0, a.nowIx));
  const ci = a.closed ? a.points.findIndex((p) => p.m === a.closed && !p.now) : -1, end = set1[n - 1] ?? 0;
  // the sliders hold the difference from the plan, so they follow every change of the budget
  const { typical } = base, put = (k: 'income' | 'life' | 'extra') => (x: number) => setW(({ [k]: _, ...rest }) => (x ? { ...rest, [k]: x } : rest));
  const list = (n: string[]) => (n.length > 3 ? L('{a} and {n} more', { a: n.slice(0, 3).map((x) => L(x)).join(', '), n: n.length - 3 }) : n.map((x) => L(x)).join(', '));
  const hasDebt = all('debt').length > 0, last = base.points[n - 1], gain = last ? end - debt[n - 1] - (last.set - last.debt) : 0;
  return (
    <main className="page sea"><div className="mhead"><T as="h1">Where this year leads</T><Tabs on="/money/year" /></div>
      <section className="sheet pad"><div className="f sb wrap gap10"><T as="h2">Debts go down, your money grows</T><div className="keys"><span><i style={{ background: '#2c9a5d' }} />{L('Accounts and jars')}</span><span><i style={{ background: '#e4573d' }} />{L('Debts')}</span><span><i style={{ background: '#b9d8cc' }} />{L('Lighter means planned')}</span></div></div>
        <p className="mu" style={{ marginTop: 8 }}>{hasDebt ? closing(a.closed, debt[n - 1]) : ''} {L('The forecast never spends money you do not have.')}</p>
        <div className="flow yearf" ref={ref} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))))); }} onPointerLeave={() => setAt(null)}>
          {W0 > 0 && n > 1 && <svg width={W0} height={H + 28} role="img" aria-label={L('The year ahead')}><rect width={W0} height={H} fill="#d9f1f6" /><clipPath id="yp"><rect width={cx} height={H} /></clipPath>
            {hasDebt && <><path d={d.fill} fill="#ffc3ab" /><path d={d.fill} fill="#e4573d" clipPath="url(#yp)" /></>}<path d={s.fill} fill="#8fd0b4" fillOpacity=".9" /><path d={s.fill} fill="#2c9a5d" fillOpacity=".8" clipPath="url(#yp)" />{hasDebt && <path d={d.line} fill="none" stroke="#c0391f" strokeWidth="3" />}<path d={s.line} fill="none" stroke="#1d7a48" strokeWidth="3" />
            {min < 0 && <line x1="0" x2={W0} y1={s.Y(0)} y2={s.Y(0)} stroke="#c0391f" strokeWidth="2" />}
            <rect x={cx - 1} width="2" height={H} fill="#123b3a" />{at !== null && <rect x={s.X(at) - 1} width="2" height={H} fill="#123b3a" opacity=".45" />}
            {a.points.map((p, i) => (n <= 7 || W0 > 560 || i % 2 === 0) && <text key={i} x={Math.min(W0 - 26, Math.max(0, s.X(i) - 12))} y={H + 21} className="ax">{name(i)}</text>)}</svg>}
          {at !== null && a.points[at] ? <div className="mark tall" style={{ left: `clamp(80px, ${s.X(at)}px, ${W0 - 80}px)`, top: 12, background: '#123b3a' }}>{a.points[at].now ? L('Today') : L('End of {m}', { m: MONTHS[monthIx(a.points[at].m)] })}<small>{L('You have {a}', { a: eur(a.points[at].set) })}</small>{hasDebt && <small>{L('You owe {b}', { b: eur(a.points[at].debt) })}</small>}</div>
            : <>{ci >= 0 && <div className="tag talk" style={{ left: `clamp(8px, ${s.X(ci) - 70}px, ${W0 - 170}px)`, top: 60 }}>{L('Every debt closed')}<small>{monthName(a.closed!)}</small></div>}<div className="tag talk sunny" style={{ right: 0, top: ci > n - 3 ? 126 : 8 }}>{L('{n} is yours', { n: eur(end) })}<small>{hasDebt && debt[n - 1] > 0 ? L('{n} still owed on 31 December', { n: eur(debt[n - 1]) }) : L('31 December')}</small></div></>}
        </div></section>
      <section className="sheet pad whatif"><div className="f sb wrap"><div><T as="h2">What if</T><p className="mu sm">{L('It starts from your budget and follows it. Trying changes nothing in the plan.')} <A to="/money" className="lk">{L('Change the plan')}</A></p></div><button className="btn s o" disabled={!Object.keys(w).length} onClick={() => setW({})}><W>Back to our plan</W></button></div>
        <div className="sliders">
          <Slide t="Income a month" base={typical.income} by={w.income ?? 0} max={Math.max(100000, typical.income * 2)} c="#2c9a5d" s={list(typical.ins) || L('No income in the plan yet')} set={put('income')} />
          <Slide t="Life a month" base={typical.life} by={w.life ?? 0} max={Math.max(100000, typical.life * 2)} c="#ff8fb0" s={list(typical.outs) || L('No limits in the plan yet')} set={put('life')} />
          {hasDebt && <Slide t="Extra to debts" base={base.extraPlan} by={w.extra ?? 0} max={Math.max(100000, base.extraPlan * 3)} c="#e4573d" s={L('On top of the regular payments, the dearest first')} set={put('extra')} />}
        </div>{Object.keys(w).length > 0 && <p className="sb6" style={{ marginTop: 14 }}>{L('Compared with the plan: {n} by 31 December.', { n: `${gain > 0 ? '+' : ''}${eur(gain)}` })}{a.closed !== base.closed && a.closed ? ` ${L('Debts close in {m}.', { m: monthName(a.closed) })}` : ''}</p>}</section>
    </main>
  );
}
const closing = (closed: string | null, left: number) => (closed ? (closed.startsWith(String(thisYear)) ? L('At this pace the last debt is gone in {m}.', { m: monthName(closed) }) : L('At this pace {n} is still owed at the end of the year, and the last debt is gone in {m}.', { n: eur(left), m: monthName(closed) })) : L('At this pace the debts do not close in the next three years.'));
/** `base` is the plan as it is now and stands exactly on the scale; `by` is how far you moved away from it. */
const Slide = ({ t, base, by, max, c, s, set: put }: { t: string; base: number; by: number; max: number; c: string; s: string; set: (n: number) => void }) => {
  const step = 2500, min = base % step, top = min + Math.ceil((max - min) / step) * step, v = Math.max(0, base + by), at = (x: number) => Math.min(1, Math.max(0, (x - min) / (top - min))), pc = at(v);
  return <label className="slide"><span className="f sb"><span className="sb6"><W>{t}</W></span><b className="n" style={{ fontSize: 19 }}>{eur(v)}</b></span>
    <span className="rail" style={{ ['--bn' as any]: at(base) }}><input type="range" min={min} max={top} step={step} value={v} onChange={(e) => put(Number(e.target.value) - base)} style={{ ['--c' as any]: c, ['--p' as any]: `calc(9px + (100% - 18px)*${pc})` }} /></span>
    <span className="mu sm">{by ? L('Your plan is {n}', { n: eur(base) }) : s}</span></label>;
};

/* ================= debts and savings ================= */
export function Harbour() {
  const jars = all('jar').filter((j) => !j.docked), debts = all('debt'), e = all('entry'), t = today();
  const [pay, setPay] = useState<{ debt?: string; jar?: string } | null>(null);
  const a = ahead(all), left = debts.reduce((s, d) => s + owedEur(d, e, t), 0);
  const boats = ['boatY', 'boatG', 'boatR', 'boatB'];
  const newJar = () => act('A new jar is in the water', () => add('jar', { title: L('New jar'), start: 0 }));
  const newDebt = () => act('Debt added', () => add('debt', { title: L('New debt'), hist: [{ d: t, b: 0 }], apr: 0, payment: 0, day: 5 }));
  const S = (id: string, p: Record<string, any>) => act('Saved', () => set(id, p));
  return (
    <main className="harbour">
      <div className="hsky"><img src={cut('sun')} alt="" className="hs" /><img src={cut('cloud')} alt="" className="hc" /><div className="mhead"><T as="h1">Bring them to the harbour</T><Tabs on="/money/debts" /></div></div>
      <div className="lanes">
        {(jars.length ? jars : [null]).map((j, i) => { const s = j ? saved(j, e) : 0, p = j?.target ? Math.min(1, s / j.target) : 0; return (
          <div key={j?.id ?? 'x'} className={`lane w${(i % 3) + 1}`}><img className="wave" src={cut(`w${(i % 3) + 1}`)} alt="" />
            {j ? <><button className="boat" style={{ left: `calc(var(--from) + (var(--to) - var(--from)) * ${p})` }} aria-label={L('Put money into {n}', { n: j.title })} onClick={() => setPay({ jar: j.id })}><img src={cut(boats[i % 4])} alt="" /></button>
              <div className="lname"><Edit as="h3" v={j.title} set={(x) => x && S(j.id, { title: x })} /><span className="n sb6">{eur(s)} {L('of')} <Sum v={j.target} zero={L('how much?')} set={(c) => S(j.id, { target: Math.abs(c) || null })} /></span><span className="sm lm"><Sum v={j.monthly} zero={L('no plan')} set={(c) => S(j.id, { monthly: Math.abs(c) || null })} /> {L('a month')}{a.jarsFull[j.id] ? `, ${L('full in {m}', { m: monthName(a.jarsFull[j.id]) })}` : ''}</span></div>
              <div className="lbtn"><button className="btn s w" onClick={() => setPay({ jar: j.id })}><Plus size={15} weight="bold" /><W>Put in</W></button><More list={[[L('It is full, dock it'), () => act('Docked', () => set(j.id, { docked: t }))], [L('Remove'), () => act('Jar removed', () => drop(j.id))]]} /></div></>
              : <div className="lname"><T as="h3">No boats yet</T><T as="span">Every jar is a boat. It moves to the harbour as it fills.</T></div>}
          </div>); })}
        <div className="shore"><img src={cut('palm')} alt="" className="pa" /><img src={cut('light')} alt="" className="li" /><img src={cut('hill')} alt="" className="hi" /><div><T as="h3">Harbour</T><T as="div" className="sb6 sm">Full jars dock here</T><button className="btn w s" onClick={newJar}><Plus size={16} weight="bold" /><W>New jar</W></button></div></div>
      </div>
      <section className="deep">
        <div className="f wrap" style={{ gap: '6px 18px', alignItems: 'baseline' }}><T as="h2">Debts</T><p>{debts.length === 0 ? L('None written down.') : left <= 0 ? L('All closed. Well done, both of you.') : `${L('{n} left.', { n: eur(left) })} ${closing(a.closed, a.points.at(-1)!.debt)}`}</p></div>
        {(a.short[ym(t)] ?? 0) > 0 && <div className="warn2 f sb wrap gap10"><span>{L('The plan for {m} is {n} bigger than the money you have, so some payments will take longer than they say.', { m: MONTHS[monthIx(t)], n: eur(a.short[ym(t)]) })}</span><A to="/money#health" className="link sunl"><W>See what would help</W></A></div>}
        <div className="debts">
          {debts.map((d) => { const now = owed(d, e, t), was = firstOwed(d), cur = d.cur ?? CUR, c = a.byDebt[d.id]; return (
            <section key={d.id} className="sheet pad"><div className="f sb gap10"><Edit as="h3" className="grow" v={d.title} set={(x) => x && S(d.id, { title: x })} /><More list={[[L('Remove'), () => act('Debt removed', () => drop(d.id))]]} /></div>
              <div className="gl n" style={{ fontSize: inCur(now, cur).length > 11 ? 36 : 46, marginTop: 6 }}><Sum v={now} cur={cur} set={(v) => S(d.id, { hist: [...(d.hist ?? []).filter((h: any) => h.d !== t), { d: t, b: Math.abs(v) }] })} /></div><div className="f sb dsub"><span className="mu n">{cur !== CUR ? eur(owedEur(d, e, t)) : ''}</span>{now > 0 && c && <span className="chip y s">{L('Closes in {m}', { m: monthName(c) })}</span>}</div>
              <Bar p={was ? (1 - now / was) * 100 : 0} c={d.apr ? '#e4573d' : '#ff9440'} h={18} />
              <div className="dset"><Row l={L('A month')}><Sum v={d.payment} set={(v) => S(d.id, { payment: Math.abs(v) })} /></Row><Row l={L('Extra a month')}><Sum v={d.extra} set={(v) => S(d.id, { extra: Math.abs(v) || null })} /></Row><Row l={L('Interest a year')}><Num v={d.apr ?? 0} unit="%" set={(v) => S(d.id, { apr: Math.max(0, v ?? 0) })} /></Row><Row l={L('Day of the month')}><Num v={d.day ?? 5} set={(v) => S(d.id, { day: Math.max(1, Math.min(31, Math.round(v ?? 5))) })} /></Row><Row l={L('Whose')}><Av w={d.who} x onClick={() => S(d.id, { who: nextWho(d.who) })} /></Row><Row l={L('Currency')}><Choose v={cur} set={(v) => S(d.id, v === CUR ? { cur: null, fx: null } : { cur: v, fx: debts.find((x) => x.id !== d.id && x.cur === v && x.fx)?.fx ?? null })} list={[...new Set([CUR, 'EUR', 'USD', 'GBP', 'CHF', 'PLN', 'CZK', 'SEK', 'NOK', 'DKK', 'CAD', 'AUD', 'JPY', 'INR', 'BRL', 'MXN', 'TRY', 'UAH'])].map((x) => [x, x])} /></Row>{cur !== CUR && <Row l={L('One {c} is', { c: CUR })}><Num v={d.fx} unit={cur} ph={L('type the rate')} set={(v) => { const fx = perEuro(v, cur); act('Saved', () => debts.forEach((x) => (x.id === d.id || x.cur === cur) && set(x.id, { fx }))); }} /></Row>}</div>
              <div className="f sb gap10 sm dfoot"><span className="mu">{d.apr ? L('About {n} of interest this month', { n: inCur(Math.round((now * d.apr) / 1200), cur) }) : L('No interest')}</span><button className="link" onClick={() => setPay({ debt: d.id })}><W>Record a payment</W></button></div></section>); })}
          <section className="dash"><T as="h3">Pay the dearest first</T><T as="p">The hub puts extra money on the debt with the highest interest. A closed debt hands its payment to the next one.</T><button className="link sunl" onClick={newDebt}><Plus size={17} weight="bold" /><W>Add a debt</W></button></section>
        </div>
        {all('jar').some((j) => j.docked) && <><T as="h3" style={{ marginTop: 26 }}>In the harbour</T><div className="sheet pad docked">{all('jar').filter((j) => j.docked).map((j) => <div key={j.id} className="line n"><Edit className="sb6 grow" v={j.title} set={(x) => x && S(j.id, { title: x })} /><Sum className="b" v={saved(j, e)} set={(v) => S(j.id, { start: Math.abs(v) - (saved(j, e) - (j.start ?? 0)) })} /><button className="btn s o" onClick={() => S(j.id, { docked: null })}><W>Set sail again</W></button><More list={[[L('Remove'), () => act('Jar removed', () => drop(j.id))]]} /></div>)}</div></>}
        <Owed />
      </section>
      {pay && <AddEntry close={() => setPay(null)} {...pay} />}
    </main>
  );
}

/* ---------- who owes us ---------- */
function Owed() {
  const list = all('lent'), e = all('entry'), t = today();
  const [back, setBack] = useState<string | null>(null);
  const left = (l: Item) => lentLeft(l, e), total = list.reduce((s, l) => s + left(l), 0), dated = list.filter((l) => l.date || l.monthly).reduce((s, l) => s + left(l), 0);
  const S = (id: string, p: Record<string, any>) => act('Saved', () => set(id, p));
  const more = () => act('Written down', () => add('lent', { title: L('Someone'), amount: 0 }));
  return (
    <div className="owed" id="owed">
      <div className="f wrap" style={{ gap: '6px 18px', alignItems: 'baseline' }}><T as="h2">Owed to us</T><p>{list.length === 0 ? L('Nobody owes you anything.') : dated >= total ? L('{n} in all. It is in the budget of the month it comes back.', { n: eur(total) }) : L('{n} in all, {d} with a date. Give a sum a date and it joins the budget of that month.', { n: eur(total), d: eur(dated) })}</p></div>
      {list.length > 0 && <div className="sheet pad lents">{list.map((l) => { const now = left(l), gave = e.filter((x) => x.lent === l.id && x.done && x.dir === 'in').reduce((s, x) => s + x.amount, 0); return (
        <div key={l.id} className="lentr n"><Av w={l.who} x onClick={() => S(l.id, { who: nextWho(l.who) })} />
          <div className="who1"><Edit as="h3" v={l.title} set={(x) => x && S(l.id, { title: x })} />{gave > 0 && <><Bar p={(gave / (gave + now)) * 100} c="#2c9a5d" h={8} /><span className="mu sm">{L('{n} came back', { n: eur(gave) })}</span></>}</div>
          <div className="gl big1"><Sum v={now} set={(v) => S(l.id, { amount: (l.amount ?? 0) + Math.abs(v) - now })} /></div>
          <label className="cell1"><span className="mu sm">{L('Comes back')}</span><span className="sb6"><DatePick v={l.date} ph={L('Set a date')} clear set={(d) => S(l.id, { date: d })} /></span></label>
          <div className="cell1"><span className="mu sm">{L('In parts, a month')}</span><span className="sb6"><Sum v={l.monthly} zero={L('all at once')} set={(v) => S(l.id, { monthly: Math.abs(v) || null })} /></span></div>
          {now > 0 ? <button className="btn s" onClick={() => setBack(l.id)}><W>It came back</W></button> : <span className="chip s">{L('All back')}</span>}
          <More list={[[l.locked ? L('Expect it like the others') : L('It is a deposit, do not remind me'), () => S(l.id, { locked: l.locked ? null : true })], [L('Remove'), () => act('Removed', () => drop(l.id))]]} /></div>); })}</div>}
      <button className="link sunl" onClick={more}><Plus size={17} weight="bold" /><W>Someone owes us</W></button>
      {back && <AddEntry close={() => setBack(null)} lent={back} />}
    </div>
  );
}
