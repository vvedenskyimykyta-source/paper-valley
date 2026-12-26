'use client';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, Plus } from '@phosphor-icons/react';
import { active, inWeek, MAX_WEEK, moves, papersDue, sphere, thisWeek, waiting } from '@/lib/model';
import { act, add, all, drop, get, say as toast, set, type Item } from '@/lib/store';
import { daysLeft, plus, say, short, today, weekName, weekOf, within, thisYear } from '@/lib/year';
import { A, art, Av, Choose, cut, DatePick, go, nextWho, person, Tick, useMe, type Who, inkOn } from '@/ui/kit';
import { Edit, L, T, W } from '@/ui/words';
import { More, short6, url } from './Goals';

/** Ticks a task. A repeating one leaves its next copy in the right week. */
export function finish(t: Item) {
  act(t.done ? 'Not done yet' : 'Done', () => {
    set(t.id, { done: t.done ? null : today() });
    if (!t.done && t.repeat) {
      const base = t.week ?? thisWeek(), next = t.repeat === 'month' ? weekOf(plus(base, 28)) : plus(base, 7);
      if (!all('task').some((x) => x.from === t.id)) add('task', { title: t.title, who: t.who, goal: t.goal, repeat: t.repeat, week: next, from: t.id });
    }
  });
}
export function pull(t: Item, w = thisWeek(), who?: Who) {
  const w2 = who ?? (t.who as Who) ?? 'a';
  if (inWeek(w).filter((x) => x.who === w2 && x.id !== t.id).length >= MAX_WEEK) return toast(L('{name} already has three. Move one out first.', { name: person(w2).name }));
  act('Pulled into the week', () => set(t.id, { week: w, who: w2, moves: moves(t) || null, small: null }));
}
const where = (t: Item) => { const g = get(t.goal), p = get(t.paper); return g ? `${sphere(g.sphere).name}, ${g.title}` : p ? `${L('Papers')}, ${p.title}` : t.due ? L('Due {d}', { d: short(t.due) }) : ''; };
const saveTitle = (t: Item) => (v: string) => (v ? act('Task saved', () => set(t.id, { title: v })) : act('Task removed', () => drop(t.id)));

export function TaskLine({ t }: { t: Item }) {
  return <div className="t"><Tick on={!!t.done} label={t.title} set={() => finish(t)} /><Edit className={`grow ${t.done ? 'past' : ''}`} v={t.title} set={saveTitle(t)} /><Av w={t.who} x /></div>;
}

export default function Tasks() {
  const [w, setW] = useState(thisWeek());
  const now = w === thisWeek();
  return (
    <main className="page grass">
      <div className="head">
        <div><h1 className="mid1 f gap6 wk">{weekName(w)}<button className="ico" aria-label={L('Week before')} disabled={w <= weekOf(`${thisYear}-01-01`)} onClick={() => setW(plus(w, -7))}><ArrowLeft size={24} weight="bold" /></button><button className="ico" aria-label={L('Week after')} disabled={w >= weekOf(`${thisYear}-12-31`)} onClick={() => setW(plus(w, 7))}><ArrowRight size={24} weight="bold" /></button></h1>
          <T as="p">Three things each. When they are done, the week is done.</T></div>
        <NewTask w={w} />
      </div>
      <div className="tgrid">
        <Column who="a" w={w} /><Column who="b" w={w} />
        <PapersCard />
        <Waiting w={now ? w : thisWeek()} />
      </div>
    </main>
  );
}
function NewTask({ w }: { w: string }) {
  const me = useMe();
  const [on, setOn] = useState(false);
  if (on) return <div className="sheet newt"><Edit start className="sb6" ph={L('What needs doing?')} onEnd={() => setOn(false)} set={(t) => { if (t) act('Added', () => add('task', { title: t, who: me, ...(inWeek(w).filter((x) => x.who === me).length < MAX_WEEK ? { week: w } : {}) })); }} /></div>;
  return <button className="btn" onClick={() => setOn(true)}><Plus size={18} weight="bold" /><W>New task</W></button>;
}
function Column({ who, w }: { who: Who; w: string }) {
  const p = person(who), list = inWeek(w).filter((t) => t.who === who), done = list.filter((t) => t.done).length;
  const [slot, setSlot] = useState<number | null>(null);
  const ph = ['Add your first task', 'Add a second', 'Add a third'];
  return (
    <section className="sheet col">
      <header style={{ background: p.color, color: inkOn(p.color) }}><div><A to={`/me/${who}`}><h2>{p.name}</h2></A><div className="sb6">{list.length ? L('{n} of {of} done', { n: done, of: Math.max(MAX_WEEK, list.length) }) : L('Three free slots')}</div></div><img src={cut(who === 'a' ? 'one' : 'two')} alt="" /></header>
      <div className="rows">
        {list.map((t) => (
          <div key={t.id} className="line"><Tick big on={!!t.done} label={t.title} set={() => finish(t)} />
            <div className="grow"><Edit as="h4" className={t.done ? 'past' : ''} v={t.title} set={saveTitle(t)} />{(where(t) || t.repeat) && <div className="mu sm">{[where(t), t.repeat === 'week' ? L('every week') : t.repeat === 'month' ? L('every month') : ''].filter(Boolean).join(', ')}</div>}</div><TaskMore t={t} /></div>
        ))}
        {Array.from({ length: Math.max(0, MAX_WEEK - list.length) }, (_, i) => list.length + i).map((i) => slot === i
          ? <div key={i} className="line"><span className="chk big" /><Edit start className="sb6 grow" ph={L('One small thing')} onEnd={() => setSlot(null)} set={(t) => { if (t) act('Added', () => add('task', { title: t, who, week: w })); }} /></div>
          : <button key={i} className="slotline" onClick={() => setSlot(i)}><span><Plus size={13} weight="bold" /></span>{L(ph[i])}</button>)}
      </div>
    </section>
  );
}
export function TaskMore({ t }: { t: Item }) {
  return <More list={[
    [L('Give it to {name}', { name: person(t.who === 'a' ? 'b' : 'a').name }), () => { if (t.week && inWeek(t.week).filter((x) => x.who === nextOther(t.who)).length >= MAX_WEEK) toast(L('No free slot there this week')); else act('Handed over', () => set(t.id, { who: nextOther(t.who) })); }],
    [t.repeat ? L('Stop repeating') : L('Repeat every week'), () => act('Saved', () => set(t.id, { repeat: t.repeat ? null : 'week' }))],
    [L('Repeat every month'), () => act('Saved', () => set(t.id, { repeat: 'month' })), !t.repeat],
    [L('Not this week'), () => act('Moved to Waiting', () => set(t.id, { week: null, moves: (t.moves ?? 0) + 1 })), !!t.week && !t.done],
    ...active().filter((g) => g.id !== t.goal).map((g) => [`${L('For')}: ${g.title}`, () => act('Tied to the goal', () => set(t.id, { goal: g.id }))] as [string, () => void]),
    [L('Untie from the goal'), () => act('Saved', () => set(t.id, { goal: null })), !!t.goal],
    [L('Remove'), () => act('Task removed', () => drop(t.id))],
  ]} />;
}
const nextOther = (w?: string): Who => (w === 'a' ? 'b' : 'a');

function Waiting({ w }: { w: string }) {
  const list = waiting(), papers = papersDue(), me = useMe();
  const [on, setOn] = useState(false);
  return (
    <section className="sheet pad waitc" id="waiting">
      <div className="f sb wrap gap10"><T as="h2">Waiting</T><button className="link" onClick={() => setOn(true)}><Plus size={17} weight="bold" /><W>Put something here</W></button></div>
      {list.length + papers.length === 0 && !on && <><T as="p" className="mu wide1">Everything that is not for this week rests here. A task can move twice. The third time you do it, make it smaller or let it go.</T><img className="plane" src={cut('plane')} alt="" /></>}
      <div style={{ marginTop: 8 }}>
        {on && <div className="line"><Av w={me} x /><Edit start className="sb6 grow" ph={L('Something for later')} onEnd={() => setOn(false)} set={(t) => { if (t) act('Added', () => add('task', { title: t, who: me })); }} /></div>}
        {papers.map((p) => <div key={p.id} className="line"><Av w={p.who} x /><div className="grow"><h4>{L('Renew: {name}', { name: p.title })}</h4><div className="mu sm">{L('Papers')}, {left(p)}</div></div><button className="btn s o" onClick={() => { const who = (p.who ?? me) as Who; if (inWeek(w).filter((x) => x.who === who).length >= MAX_WEEK) return toast(L('{name} already has three. Move one out first.', { name: person(who).name })); act('Pulled into the week', () => add('task', { title: L('Renew: {name}', { name: p.title }), who, week: w, paper: p.id })); }}><W>This week</W></button></div>)}
        {list.map((t) => { const m = moves(t); return (
          <div key={t.id} className="line wrapm"><Av w={t.who} x onClick={() => act('Changed', () => set(t.id, { who: nextWho(t.who) ?? 'a' }))} /><div className="grow"><Edit as="h4" v={t.title} set={saveTitle(t)} />{where(t) && <div className="mu sm">{where(t)}</div>}</div>
            {m >= 2 ? <div className="f wrap gap6"><span className="sb6 rd sm">{L('Moved twice, decide now')}</span><button className="btn s" onClick={() => pull(t, w)}><W>Do it</W></button><button className="btn s o" onClick={() => act('Fresh start, make it smaller', () => set(t.id, { moves: null, week: null }))}><W>Make it smaller</W></button><button className="btn s o" onClick={() => act('Let go', () => drop(t.id))}><W>Let it go</W></button></div>
              : <div className="f gap10"><span className="mu sm">{m ? L('Moved once') : L('New')}</span><button className="btn s o" onClick={() => pull(t, w)}><W>This week</W></button><TaskMore t={t} /></div>}
          </div>); })}
      </div>
    </section>
  );
}
export const tone = (p: Item) => { const d = p.runsOut ? daysLeft(p.runsOut) : 9999; return d < 90 ? ['#c0391f', '#fbe3dd'] : d < 180 ? ['#8a6500', '#fff0c2'] : ['#17734a', '#dcefe3']; };
export const left = (p: Item) => { if (!p.runsOut) return L('No end date'); const d = daysLeft(p.runsOut); return d < 0 ? L('Ran out {n} days ago', { n: -d }) : d === 0 ? L('Runs out today') : d < 700 ? L('{n} days', { n: d }) : L('{n} years', { n: Math.round(d / 365) }); };
export const byEnd = (a: Item, b: Item) => (a.runsOut ?? '9').localeCompare(b.runsOut ?? '9');
function PapersCard() {
  const list = all('paper').sort(byEnd);
  return (
    <section className="sheet papersc"><img className="cover" src={art(list.length ? 'papers' : 'papers-0')} alt="" />
      <div className="in"><div className="f sb"><T as="h2">Papers</T>{list.length > 0 && <A to="/papers" className="gr sb6"><W>All papers</W></A>}</div>
        {list.length ? <><T as="p" className="mu">What runs out next.</T>{list.slice(0, 5).map((p) => <A key={p.id} to={`/papers/${short6(p.id)}`} className="line"><i className="stick" style={{ background: tone(p)[0] }} /><div className="grow"><h4>{p.title}</h4><div className="mu sm">{p.runsOut ? say(p.runsOut) : L('No end date')}</div></div><span className="sb6 n">{left(p)}</span></A>)}</>
          : <T as="p" className="mu">Photograph passports, insurance and contracts once. Type the date once, and the hub reminds you before the paper runs out.</T>}
        <button className={`btn ${list.length ? 'o' : ''}`} onClick={() => go('/papers/new')}><Camera size={19} weight="bold" /><W>{list.length ? 'Add a paper' : 'Add the first paper'}</W></button></div>
    </section>
  );
}
export { DatePick, Choose, url, within };
