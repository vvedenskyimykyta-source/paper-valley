'use client';
import { useState } from 'react';
import { Check, Plus, X } from '@phosphor-icons/react';
import { balance, eur, planned } from '@/lib/money';
import { checkins, inWeek, MAX_WEEK, moves, thisWeek, waiting } from '@/lib/model';
import { act, add, all, drop, get, set, type Item } from '@/lib/store';
import { at, monthIx, plus, short, today, weekName, within, say, WEEKS, weekNo, ym, thisYear } from '@/lib/year';
import { A, Av, Chips, cut, go, inkOn, person, Sum, type Who } from '@/ui/kit';
import { Valley, usePhone, walk } from '@/ui/valley';
import { Edit, L, T, W } from '@/ui/words';
import { confirm, skip, trueSum } from './Money';
import { More } from './Goals';

const STEPS = ['Money', 'You two', 'Next week'];
export default function Checkin() {
  const w = thisWeek(), id = `checkin:${w}`, c = get(id);
  const [step, setStep] = useState(c?.done ? 3 : 0);
  const phone = usePhone(), n = checkins().length;
  const save = (p: Record<string, any>) => set(id, p, 'checkin');
  const next = () => { if (step === 2) act('One step up', () => save({ done: today() })); setStep(step + 1); window.scrollTo(0, 0); };
  if (step === 3) return (
    <main className="check done">
      <Valley month={monthIx(today())} dusk>{(k) => { const s = walk(k, n, WEEKS); return <div className="pin walkers step" style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.u * 0.92}%` }}><img src={cut('pair')} alt="" /><div className="tag talk">{L('You two moved here')}<small>{L('Week {n} of {of}', { n: weekNo(w), of: WEEKS })}</small></div></div>; }}</Valley>
      <div className="cdone"><T as="h1">One step up</T><p>{L(n === 1 ? 'The first check-in of the year. Good night, you two.' : '{n} check-ins this year. Good night, you two.', { n })}</p><div className="f gap10 wrap"><A to="/" className="btn w"><W>Back to the valley</W></A><button className="btn ghost" onClick={() => setStep(0)}><W>Change the answers</W></button></div></div>
    </main>
  );
  return (
    <main className="check">
      <Valley month={monthIx(today())} dusk />
      <header className="chead"><span className="gl">{L('Sunday check-in')}, {say(within(plus(w, 6)))}</span><div className="csteps">{STEPS.map((s, i) => <button key={s} className={i === step ? 'on' : i < step ? 'ok' : ''} onClick={() => setStep(i)}><i>{i < step && <Check size={13} weight="bold" />}</i>{L(s)}</button>)}<button className="ico" aria-label={L('Close')} onClick={() => go('/')}><X size={24} weight="bold" color="#fffdf8" /></button></div></header>
      <section className="sheet cbox1">
        {step === 0 && <MoneyStep next={next} c={c} save={save} />}
        {step === 1 && <YouStep next={next} c={c} save={save} phone={phone} />}
        {step === 2 && <NextWeek next={next} />}
      </section>
    </main>
  );
}
type P = { next: () => void; c?: Item; save: (p: Record<string, any>) => void };
function MoneyStep({ next, c, save }: P) {
  const acc = all('account'), e = all('entry'), t = today(), ok = (c?.ok ?? {}) as Record<string, 1>;
  const due = planned(all, ym(t)).filter((p) => p.date <= t);
  const fix = (a: Item, real: number) => { act('The balance is true again', () => { trueSum(a, real); save({ ok: { ...ok, [a.id]: 1 } }); }); };
  return (
    <>
      <T as="h2">Is this what you have?</T><T as="p" className="mu">Look at your bank apps. If a number is off, type the real one.</T>
      <div style={{ marginTop: 12 }}>{acc.map((a) => <div key={a.id} className="line"><h4 className="grow">{a.title || person(a.who).name}</h4><div className="inp n bal"><Sum v={balance(a, acc, e, t)} set={(v) => fix(a, v)} /></div><button className={`btn ${ok[a.id] ? 'good' : 'o'}`} aria-pressed={!!ok[a.id]} onClick={() => save({ ok: { ...ok, [a.id]: ok[a.id] ? null : 1 } })}>{ok[a.id] && <Check size={16} weight="bold" />}<W>Right</W></button></div>)}
        {acc.length === 0 && <div className="weektask"><T as="p">There are no accounts in the hub yet. Add them in Money, it takes two minutes.</T><A to="/money" className="gr sb6"><W>Open Money</W></A></div>}</div>
      {due.length > 0 && <div className="sunbox soft1"><h4>{due.length === 1 ? L('One payment waits for an answer') : L('{n} payments wait for an answer', { n: due.length })}</h4>{due.map((p) => <div key={p.key} className="f sb gap10 wrap" style={{ marginTop: 8 }}><span className="n">{p.title}, {eur(p.amount)}, {L('planned for {d}', { d: short(p.date) })}</span><span className="f gap6"><button className="btn s" onClick={() => confirm(p)}>{L(p.dir === 'in' ? 'It came' : 'Paid')}</button><button className="btn s o" onClick={() => skip(p)}><W>Not this time</W></button></span></div>)}</div>}
      <Foot n={1} t="Next, the two of you" next={next} />
    </>
  );
}
const Foot = ({ n, t, next, note }: { n: number; t: string; next: () => void; note?: string }) => <div className="f sb wrap gap10 cfoot"><span className="mu">{note ?? L('{n} of 3, about three minutes', { n })}</span><button className="btn co" onClick={next}><W>{t}</W></button></div>;
const FREE = ['None', '1 hour', '2 to 3', 'More'];
function YouStep({ next, c, save, phone }: P & { phone: boolean }) {
  const [one, setOne] = useState<Who>('a');
  const col = (w: Who) => {
    const v = (c?.[w] ?? {}) as { energy?: number; self?: string; good?: string }, p = person(w), put = (x: object) => save({ [w]: { ...v, ...x } });
    return (
      <div key={w} className="you"><div className="f gap10"><Av w={w} /><h3>{p.name}</h3></div>
        <div className="lb"><W>Energy this week</W></div><div className="energy" role="radiogroup" aria-label={L('Energy this week')}>{Array.from({ length: 10 }, (_, i) => i + 1).map((i) => <button key={i} role="radio" aria-checked={v.energy === i} style={{ ['--h' as any]: `${28 + (i - 1) * 6.6}px`, background: i <= (v.energy ?? 0) ? p.color : '#e2ece8', color: i <= (v.energy ?? 0) ? inkOn(p.color) : '#123b3a' }} onClick={() => put({ energy: i })}>{i}</button>)}</div>
        <div className="lb"><W>Time only for yourself</W></div><Chips v={v.self as any} set={(s) => put({ self: s })} list={FREE.map((f) => [f, L(f)])} />
        <div className="lb"><W>What was good?</W></div><textarea className="inp area" key={`${w}`} defaultValue={v.good ?? ''} maxLength={400} placeholder={L('One line is enough')} onBlur={(e) => { if (e.target.value !== (v.good ?? '')) put({ good: e.target.value }); }} /></div>);
  };
  return (
    <><T as="h2">How was the week for you?</T><div className="yous">{phone ? col(one) : <>{col('a')}<i />{col('b')}</>}</div>
      {phone && one === 'a' ? <button className="btn co big" onClick={() => { setOne('b'); window.scrollTo(0, 0); }}>{L('Pass the phone to {name}', { name: person('b').name })}</button> : <Foot n={2} t="Next, the week ahead" next={next} note={L('Nobody is scored. This is only so you notice in time.')} />}</>
  );
}
function NextWeek({ next }: { next: () => void }) {
  const now = thisWeek(), day = at(today()).getDay();
  // from Friday on the plan is for the week that comes, earlier it is for this one
  const early = day >= 1 && day <= 4;
  const w = early || plus(now, 7) > `${thisYear}-12-31` ? now : plus(now, 7);
  const old = inWeek(now).filter((t) => !t.done && w !== now), pool = [...old, ...waiting()];
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<Who | null>(null);
  const [typing, setTyping] = useState<Who | null>(null);
  const put = (t: Item, who: Who) => { if (inWeek(w).filter((x) => x.who === who).length >= MAX_WEEK) return; act('Pulled into the week', () => set(t.id, { week: w, who, moves: moves(t) + (t.week === now && w !== now ? 1 : 0) || null })); };
  return (
    <><h2>{L('Three things each for {week}', { week: weekName(w) })}</h2>
      <div className="plan3">
        {(['a', 'b'] as const).map((who) => { const list = inWeek(w).filter((t) => t.who === who), p = person(who); return (
          <div key={who} className={over === who ? 'over' : ''} onDragOver={(e) => { e.preventDefault(); setOver(who); }} onDragLeave={() => setOver(null)} onDrop={(e) => { e.preventDefault(); setOver(null); const t = get(drag); if (t) put(t, who); setDrag(null); }}>
            <div className="f gap10" style={{ marginBottom: 12 }}><Av w={who} /><h3>{p.name}</h3></div>
            {list.map((t) => <div key={t.id} className="pslot" style={{ borderColor: p.color }}><Edit as="h4" className="grow" v={t.title} set={(v) => v && act('Task saved', () => set(t.id, { title: v }))} /><button className="ico small" aria-label={L('Not this week')} onClick={() => act('Back to Waiting', () => set(t.id, { week: null }))}><X size={16} weight="bold" color="#4b6968" /></button></div>)}
            {Array.from({ length: Math.max(0, MAX_WEEK - list.length) }, (_, i) => i === 0 && typing === who
              ? <div key={i} className="pslot" style={{ borderColor: p.color }}><Edit start as="h4" className="grow" ph={L('One small thing')} onEnd={() => setTyping(null)} set={(v) => { if (v) act('Added', () => add('task', { title: v, who, week: w })); }} /></div>
              : <button key={i} className="pempty" onClick={() => setTyping(who)}><Plus size={16} weight="bold" /><W>Write or drop a task</W></button>)}
          </div>); })}
        <div><T as="h3" style={{ lineHeight: '34px', marginBottom: 12 }}>Ready to pull</T>
          {pool.length === 0 && <T as="p" className="mu">Nothing is waiting. A clean table.</T>}
          {pool.map((t) => <div key={t.id} className="pullme" draggable onDragStart={(e) => { setDrag(t.id); e.dataTransfer.setData('text/plain', t.title); e.dataTransfer.effectAllowed = 'move'; }}><div className="grow"><h4>{t.title}</h4><div className="mu sm">{old.includes(t) ? L('Left from this week') : moves(t) >= 2 ? L('Moved twice, decide now') : moves(t) ? L('Moved once') : L('New')}</div></div>{(['a', 'b'] as const).map((who) => <Av key={who} w={who} x onClick={() => put(t, who)} />)}<More list={[[L('Let it go'), () => act('Let go', () => drop(t.id))]]} /></div>)}</div>
      </div>
      <Foot n={3} t="Finish the check-in" next={next} note={L('Three is enough. The rest can wait.')} /></>
  );
}
