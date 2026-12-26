'use client';
import { SIGN } from '@/lib/env';
import { useState } from 'react';
import { ArrowRight, Check, Plus } from '@phosphor-icons/react';
import { advice, health, SIGNS, vitals, word, type Advice, type Sign, type Vitals } from '@/lib/health';
import { ahead, eur } from '@/lib/money';
import { act, all, set } from '@/lib/store';
import { MON, MONTHS, monthIx, thisYear, today, ym, ymOf } from '@/lib/year';
import { A, cut, monthName } from '@/ui/kit';
import { L, T, W } from '@/ui/words';

const SHORT: Record<Sign['id'], string> = { rent: 'Rent', costs: 'Living', due: 'Payments', aside: 'Cushion', debt: 'Debt size', left: 'Left over' };
const tone = (n: number) => (n >= 75 ? '#0f7a62' : n >= 40 ? '#8a5a00' : '#c0391f');
const tree = (n: number) => (n >= 75 ? 'tree' : n >= 40 ? 'treeY' : 'sprout');
/** The measure in the words of its goal. */
function said(id: Sign['id'], x: number) {
  if (id === 'aside') return x < 1 ? (Math.floor(x * 30) === 1 ? L('1 day') : L('{n} days', { n: Math.floor(x * 30) })) : L('{n} months', { n: x.toFixed(1) });
  if (id === 'debt') return L('{n} incomes', { n: x.toFixed(1) });
  return `${Math.round(x * 100)}%`;
}
/** What helps, in words. */
function words(t: Advice, m: string): { title: string; text: string } {
  const n = t.n, e = (k: string) => eur(n[k] ?? 0), M = MONTHS[monthIx(m)];
  switch (t.id) {
    case 'short': return { title: L('{m} asks for {n} more than you have', { m: M, n: e('short') }), text: t.t ? L('{d} wants {all} at once. There is room for {now}, and the rest is gone by {c}.', { d: t.t.name, all: e('all'), now: e('now'), c: t.t.m ? monthName(t.t.m) : L('later') }) : L('The planned payments are bigger than the money on the accounts and the money that comes. Move one of them or make it smaller.') };
    case 'dear': return { title: L('{d} costs {n} of interest a month', { d: t.t!.name, n: e('month') }), text: `${L('It is your dearest debt, {p}% a year. Every {c}100 you put there saves about {s} in a year.', { c: SIGN, p: n.apr, s: e('save') })}${n.jars ? ` ${L('Meanwhile {j} a month goes into jars.', { j: e('jars') })}` : ''}` };
    case 'costs': return { title: L('Spend {n} a month less', { n: e('cut') }), text: L('Living costs take {p}% of the income, the goal is 50%. The biggest ones after rent: {top}.', { p: n.share, top: t.t!.top }) };
    case 'income': return { title: L('Earn {n} a month more', { n: e('more') }), text: L('Income moves five of the six trees at once. Nothing else does that.') };
    case 'aside': return { title: L('Put aside one month of living, {n}', { n: e('one') }), text: `${L('The jars would last {d} days now.', { d: n.days })}${n.months ? ` ${L('At {s} a month it takes {k} months.', { s: e('monthly'), k: n.months })}` : ''}` };
    case 'goals': return { title: L('Your goals cost {n} this year', { n: e('total') }), text: `${L('The money plan does not have this sum anywhere.')}${t.t ? ` ${L('The first big one is {g}, {s} in {m}.', { g: t.t.name, s: e('one'), m: MONTHS[n.month] })}` : ''}` };
    default: return { title: L('{n} is owed to you without a date', { n: e('back') }), text: L('Ask for a date and write it down. Then the sum joins the budget of its month.') };
  }
}
const WHERE: Record<string, [string, string]> = { dear: ['/money/debts', 'Open debts'], aside: ['/money/debts', 'Open jars'], goals: ['/goals', 'Open goals'], back: ['/money/debts#owed', 'Set the date'], short: ['/money/debts', 'Open debts'] };

export function BudgetHealth({ m, setM }: { m: string; setM: (m: string) => void }) {
  const [tried, setTried] = useState<string[]>([]);
  const [on, setOn] = useState<Sign['id'] | null>(null);
  const [every, setEvery] = useState(false);
  const now = today(), sim = ahead(all, {}, now), v = vitals(all, m, now, sim), base = health(v);
  if (!base) return null;
  const tips = m < ym(now) ? [] : advice(all, m, v, now, sim), used = tips.filter((t) => t.fix && tried.includes(t.id));
  const h = health(used.reduce((x: Vitals, t) => t.fix!(x), v)) ?? base;
  const weakest = [...h.signs].map((s) => ({ ...s, lost: (100 - s.points) * SIGNS.find((x) => x.id === s.id)!.weight })).sort((a, b) => b.lost - a.lost)[0].id;
  const pick = on ?? weakest, sign = SIGNS.find((s) => s.id === pick)!, got = h.signs.find((s) => s.id === pick)!;
  const months = MONTHS.map((_, i) => ymOf(i, thisYear)), scores = months.map((k) => (k < ym(now) && !all('entry').some((e) => e.done && ym(e.date) === k) ? null : health(vitals(all, k, now, sim))?.score ?? null));
  const shown = every ? tips : tips.slice(0, 4);
  return (
    <section className="sheet health" id="health">
      <div className="orchard">
        <img src={cut('sun')} alt="" className="osun" /><img src={cut('cloud')} alt="" className="ocl" />
        <div className="ohead"><T as="h2">Budget health</T>
          <div className="f base gap10"><span className="gl n oscore" key={h.score}>{h.score}</span><span className="sb6">{L('of 100')}<br />{L(word(h.score))}{used.length > 0 && <b className="gr">, {h.score >= base.score ? '+' : ''}{h.score - base.score}</b>}</span></div></div>
        <div className="trees" role="group" aria-label={L('Six measures')}>{h.signs.map((s) => (
          <button key={s.id} className={s.id === pick ? 'on' : ''} aria-pressed={s.id === pick} aria-label={`${L(SHORT[s.id])}, ${s.points} ${L('of 100')}`} onClick={() => setOn(s.id)}>
            <span className="crown"><img src={cut(tree(s.points))} alt="" style={{ ['--h' as any]: (tree(s.points) === 'sprout' ? 0.17 + s.points * 0.005 : 0.42 + s.points * 0.0058).toFixed(3) }} /></span>
            <span className="plate"><b>{L(SHORT[s.id])}</b><span className="n" style={{ color: tone(s.points) }}>{said(s.id, s.value)}</span></span></button>))}</div>
      </div>
      <div className="osay"><div className="f sb wrap gap10"><h3>{L(sign.name)}, {said(pick, got.value)}</h3><span className="sb6 n" style={{ color: tone(got.points) }}>{L('{n} of 100', { n: got.points })}</span></div>
        <p>{L('Goal: {g}.', { g: L(sign.goal) })} <span className="mu">{L(sign.about)}</span></p>
        <div className="ostrip" role="group" aria-label={L('Score by month')}>{months.map((k, i) => <button key={k} disabled={scores[i] === null} className={k === m ? 'on' : ''} aria-pressed={k === m} aria-label={`${MONTHS[i]}, ${scores[i] ?? L('nothing yet')}`} onClick={() => { setTried([]); setM(k); }}><span className="n">{scores[i] ?? ''}</span><i style={{ height: `${Math.max(3, (scores[i] ?? 0) * 0.5)}px` }} /><span>{MON[i]}</span></button>)}</div>
        <T as="p" className="mu sm">The score of each month if you keep to the plan. Tap a month to see its trees.</T></div>
      <div className="otips"><T as="h3">What would help</T>
        {tips.length === 0 && <T as="p" className="mu">This month is behind you. Look at the one you are in.</T>}
        {shown.map((t) => { const w = words(t, m), yes = tried.includes(t.id), gain = t.fix ? (health(t.fix(v))?.score ?? 0) - base.score : 0; return (
          <div key={t.id} className={`tip2 ${yes ? 'on' : ''}`}><div className="f sb gap10" style={{ alignItems: 'flex-start' }}><h4>{w.title}</h4>{gain > 0 && <button className={`chip s ${yes ? 'on' : 'y'}`} aria-pressed={yes} onClick={() => setTried(yes ? tried.filter((x) => x !== t.id) : [...tried, t.id])}>{yes ? <Check size={13} weight="bold" /> : <Plus size={13} weight="bold" />}{L('{n} points', { n: gain })}</button>}</div>
            <p className="sm">{w.text}</p>
            {t.pay && m === ym(now) ? <button className="link sm" onClick={() => { setTried(tried.filter((x) => x !== t.id)); act('The payment fits the month now', () => set(t.pay!.debt, { payment: t.pay!.sum })); }}>{L('Pay {n} this month instead', { n: eur(t.pay.sum) })}</button> : WHERE[t.id] && <A to={WHERE[t.id][0]} className="link sm"><W>{WHERE[t.id][1]}</W><ArrowRight size={14} weight="bold" /></A>}</div>); })}
        {tips.length > 4 && <button className="link" onClick={() => setEvery(!every)}>{every ? L('Show less') : L('{n} more', { n: tips.length - 4 })}</button>}
        {tips.some((t) => t.fix) && <T as="p" className="mu sm">Tap the points to try a change on the trees. Nothing is saved.</T>}</div>
    </section>
  );
}
/** The score alone, for the valley. */
export function Score() {
  const h = health(vitals(all, ym(today())));
  return h && <div className="f sb gap10 scorel"><span className="sb6"><W>Budget health</W></span><span className="grow bar" style={{ height: 8 }}><b style={{ width: `${h.score}%`, background: h.score >= 75 ? '#2c9a5d' : h.score >= 40 ? '#ffc83d' : '#e4573d' }} /></span><b className="n">{L('{n} of 100', { n: h.score })}</b></div>;
}
