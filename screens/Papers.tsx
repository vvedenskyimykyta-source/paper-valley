'use client';
import { useEffect, useRef, useState } from 'react';
import { Camera, Car, Cat, FileText, Heartbeat, HouseLine, IdentificationCard, Plus, Trash } from '@phosphor-icons/react';
import { act, add, all, drop, get, set, type Item } from '@/lib/store';
import { active } from '@/lib/model';
import { inWeek, MAX_WEEK, thisWeek } from '@/lib/model';
import { say } from '@/lib/year';
import { A, AddPhoto, Back, Chips, Choose, Close, DatePick, go, Num, person, Photo, Row, useMe, type Who } from '@/ui/kit';
import { Edit, L, T, W } from '@/ui/words';
import { byEnd, left, tone } from './Tasks';
import { short6 } from './Goals';

const KINDS = [['id', 'Passport or card', IdentificationCard], ['home', 'Home', HouseLine], ['car', 'Car', Car], ['health', 'Health', Heartbeat], ['cat', 'The cat', Cat], ['other', 'Something else', FileText]] as const;
const Icon = ({ k, c, s = 56 }: { k?: string; c: string; s?: number }) => { const I = (KINDS.find((x) => x[0] === k) ?? KINDS[5])[2]; return <I size={s} weight="duotone" color={c} />; };

export default function Papers({ id }: { id?: string }) {
  const me = useMe();
  const [f, setF] = useState('all');
  const made = useRef(false);
  useEffect(() => {
    if (id !== 'new' || made.current) return;
    made.current = true;
    let n = '';
    act('A new paper', () => { n = add('paper', { title: L('New paper'), who: me, type: 'id', remind: 3 }); });
    go(`/papers/${short6(n)}`, true);
  }, [id, me]);
  const papers = all('paper').sort(byEnd), one = id && id !== 'new' ? get(`paper:${id}`) : undefined;
  const list = papers.filter((p) => f === 'all' || p.who === f || (f === 'none' && !p.who));
  return (
    <main className={`page sea2 ${one ? 'withone' : ''}`}>
      <div className="head"><div><T as="h1" className="mid1">Papers</T><T as="p">Everything official, with the date it stops working.</T></div><button className="btn" onClick={() => go('/papers/new')}><Camera size={19} weight="bold" /><W>Add a paper</W></button></div>
      {papers.length > 1 && <Chips paper v={f} set={setF} list={[['all', L('All {n}', { n: papers.length })], ['a', person('a').name], ['b', person('b').name], ['none', L('Ours')]]} />}
      <div className="pgrid">
        <div className="pcards">
          {list.map((p) => { const [c, bg] = tone(p); return (
            <A key={p.id} to={`/papers/${short6(p.id)}`} className={`sheet pcard ${p.id === one?.id ? 'on' : ''}`}>{p.photo ? <Photo path={p.photo} className="pic" /> : <div className="pic" style={{ background: bg }}><Icon k={p.type} c={c} /></div>}<h4>{p.title}</h4><div className="mu sm">{p.runsOut ? L('Until {d}', { d: say(p.runsOut) }) : L('No end date')}</div><div className="sb6 n" style={{ color: c, marginTop: 10 }}>{left(p)}</div></A>); })}
          {papers.length === 0 && <div className="sheet pad none1"><T as="h2">Nothing here yet</T><T as="p" className="mu">Start with the paper that worries you most. One photo and one date is enough.</T></div>}
        </div>
        {one && <One key={one.id} p={one} />}
      </div>
    </main>
  );
}
function One({ p }: { p: Item }) {
  const save = (x: Record<string, any>, t = 'Saved') => act(t, () => set(p.id, x));
  const [renew, setRenew] = useState(false);
  const task = all('task').find((t) => t.paper === p.id && !t.done);
  return (
    <section className="sheet pad one">
      <div className="f sb"><span className="onlyphone"><Back to="/papers" /></span><Edit as="h2" className="grow" v={p.title} set={(t) => t && save({ title: t })} /><span className="notphone"><Close onClick={() => go('/papers')} /></span></div>
      <div className="sb6" style={{ color: tone(p)[0], margin: '4px 0 12px' }}>{left(p)}</div>
      <AddPhoto className="bigpic" set={(x) => save({ photo: x }, 'Photo saved')}>{p.photo ? <Photo path={p.photo} /> : <><Camera size={32} weight="bold" /><W>Take a photo</W></>}</AddPhoto>
      <Row l={L('Runs out')}><DatePick v={p.runsOut} year clear set={(d) => save({ runsOut: d }, 'Date saved')} /></Row>
      <Row l={L('Remind us, months before')}><Num v={p.remind ?? 3} set={(n) => save({ remind: Math.max(0, n ?? 3) })} /></Row>
      <Row l={L('Whose')}><Choose v={p.who ?? 'both'} set={(v) => save({ who: v === 'both' ? null : v })} list={[['both', L('Ours')], ['a', person('a').name], ['b', person('b').name]]} /></Row>
      <Row l={L('What it is')}><Choose v={p.type ?? 'other'} set={(v) => save({ type: v })} list={KINDS.map((k) => [k[0], L(k[1])])} /></Row>
      <Row l={L('The original is')}><Edit v={p.where} ph={L('Which folder?')} set={(t) => save({ where: t || null })} /></Row>
      <Row l={L('Belongs to goal')}><Choose v={p.goal ?? 'no'} set={(v) => save({ goal: v === 'no' ? null : v })} list={[['no', L('No goal')], ...active().map((g) => [g.id, g.title] as [string, string])]} /></Row>
      <Edit as="p" className="mu" style={{ margin: '12px 0' }} v={p.note} multi ph={L('Notes: phone, address, what to bring')} set={(t) => save({ note: t || null })} />
      {task ? <div className="sunbox"><T as="h4">Next step is already in Tasks</T><p>{task.title}, {person(task.who as Who).name}</p></div>
        : <button className="link" onClick={() => { const w = (p.who ?? 'a') as Who; act('Task added', () => add('task', { title: L('Renew: {name}', { name: p.title }), who: w, paper: p.id, goal: p.goal, ...(inWeek().filter((x) => x.who === w).length < MAX_WEEK ? { week: thisWeek() } : {}) })); }}><Plus size={17} weight="bold" /><W>Make it a task</W></button>}
      <div className="f gap10 wrap" style={{ marginTop: 16 }}>{renew ? <span className="btn co"><DatePick v={p.runsOut} year ph={L('New date')} set={(d) => { if (d) { act('Renewed', () => { set(p.id, { runsOut: d, renewed: (p.renewed ?? 0) + 1 }); if (task) set(task.id, { done: d }); }); setRenew(false); } }} /></span> : <button className="btn co grow" onClick={() => setRenew(true)}><W>Renewed, set new date</W></button>}<button className="btn o" aria-label={L('Remove')} onClick={() => { act('Paper removed', () => drop(p.id)); go('/papers'); }}><Trash size={18} weight="bold" /></button></div>
    </section>
  );
}
