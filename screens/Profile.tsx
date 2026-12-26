'use client';
import { CalendarPlus, Check, DownloadSimple, Gift, LockSimple, PencilSimpleLine, Plus, SignOut } from '@phosphor-icons/react';
import { useState, type ReactNode } from 'react';
import { everything } from '@/lib/export';
import { barColor, checkins, goals, mainGoal, planted, progress } from '@/lib/model';
import { act, add, all, drop, set } from '@/lib/store';
import { MONTHS, thisYear, weekNo } from '@/lib/year';
import { A, art, Bar, cut, inkOn, nameOf, person, Photo, Pop, useMe, type Who } from '@/ui/kit';
import { Edit, L, setRename, T, W } from '@/ui/words';
import { More, url } from './Goals';

const COLORS = ['#1b7fa6', '#ffd23f', '#d9432a', '#2c9a5d', '#f7a8bf', '#f26a3d', '#123b3a', '#49b3a0'];
export default function Profile({ who, leave }: { who: Who; leave: () => void }) {
  const p = person(who), other: Who = who === 'a' ? 'b' : 'a', o = person(other), g = mainGoal(who), me = useMe(), ink = inkOn(p.color);
  const flags = planted().filter((x) => x.owner === who || (x.owner ?? 'both') === 'both').length;
  const mine = goals().filter((x) => x.owner === who && x !== g);
  const weeks = checkins().filter((c) => c[who]?.energy).slice(-12), low = weeks.slice(-3).length === 3 && weeks.slice(-3).every((c) => c[who].energy <= 5);
  const [adding, setAdding] = useState(false);
  const save = (x: Record<string, any>) => act('Saved', () => set(`person:${who}`, x, 'person'));
  return (
    <main className="page mepage" style={{ background: p.color, color: ink }}>
      <div className="mehead"><div><Edit as="h1" v={p.name} set={(t) => t && save({ name: t })} /><p>{flags === 1 ? L('One flag planted.') : flags ? L('{n} flags planted.', { n: flags }) : L('The first flag is still ahead.')}</p></div><div className="mefolk"><img src={cut(who === 'a' ? 'one' : 'two')} alt="" /><img src={cut(who === 'a' ? 'flagB' : 'flagY')} alt="" /></div>
        <div className="f gap10 wrap mebtn"><Pop className="btn w" face={<W>Change the colour</W>} w={236}>{(close) => <div className="swatch">{COLORS.map((c) => <button key={c} style={{ background: c }} disabled={c === o.color} aria-label={c} aria-pressed={c === p.color} onClick={() => { save({ color: c }); close(); }}>{c === p.color && <Check size={18} weight="bold" color={inkOn(c)} />}</button>)}</div>}</Pop><A to={`/me/${other}`} className="btn" style={{ background: o.color, color: inkOn(o.color) }}>{L('Go to {name}', { name: o.name })}</A></div></div>
      <div className="megrid">
        {g ? <A to={url(g)} className="sheet gcard mainc">{g.photo ? <Photo path={g.photo} className="cover" /> : <img className="cover" src={art(g.sphere)} alt="" />}<div className="in"><div className="sm sb6 mu">{L('Main goal')}</div><h2>{g.title}</h2><div className="f sb sm sb6 n"><span>{progress(g).text}</span><span className="mu">{MONTHS[g.month ?? 11]}</span></div><Bar p={progress(g).p} c={barColor(g)} h={16} /></div></A>
          : <section className="sheet pad"><T as="h2">No main goal yet</T><T as="p" className="mu" style={{ margin: '8px 0 20px' }}>One goal that is only yours.</T><A to={`/goals/new?main=${who}`} className="btn"><W>Write it</W></A></section>}
        <section className="sheet pad"><div className="f sb wrap"><T as="h2">Energy</T><T as="span" className="mu">From your Sunday check-ins</T></div>
          {weeks.length === 0 ? <T as="p" className="mu" style={{ marginTop: 12 }}>The first Sunday puts the first bar here. It is not a score, only a way to notice in time.</T>
            : <><div className="ebars">{weeks.map((c) => { const v = c[who].energy; return <div key={c.id}><span className="sm b">{v}</span><b style={{ height: v * 15, background: v <= 5 ? '#f2a07f' : p.color }} /><span className="sm mu n">{weekNo(c.id.slice(8))}</span></div>; })}</div>
              <p className="mu">{low ? L('Three weeks at 5 or lower. Move something out of this week, nothing breaks.') : L('The numbers below are the weeks of the year.')}</p></>}</section>
        <section className="sheet pad"><div className="f sb"><T as="h2">Free rewards</T><button className="link" onClick={() => setAdding(true)}><Plus size={17} weight="bold" /><W>Add</W></button></div><T as="p" className="mu">What makes you happy and costs nothing.</T>
          <div style={{ marginTop: 8 }}>{all('reward').filter((r) => r.who === who).map((r) => <div key={r.id} className="line"><Gift size={22} weight="fill" color="#d9432a" /><Edit className="sb6 grow" v={r.text} set={(t) => (t ? act('Saved', () => set(r.id, { text: t })) : act('Reward removed', () => drop(r.id)))} /><span className="mu sm">{r.used ? L('Used {n} times', { n: r.used }) : L('Not used yet')}</span><More list={[[L('Used it today'), () => act('Enjoy it', () => set(r.id, { used: (r.used ?? 0) + 1 }))], [L('Remove'), () => act('Reward removed', () => drop(r.id))]]} /></div>)}
            {adding ? <div className="line"><Gift size={22} weight="fill" color="#d9432a" /><Edit start className="sb6 grow" ph={L('A morning without an alarm')} onEnd={() => setAdding(false)} set={(t) => { if (t) act('Reward added', () => add('reward', { text: t, who })); }} /></div>
              : all('reward').every((r) => r.who !== who) && <button className="slot" onClick={() => setAdding(true)}><Plus size={16} weight="bold" /><W>Write the first one</W></button>}</div>
          {mine.length > 0 && <><T as="h3" style={{ margin: '22px 0 4px' }}>Other goals</T>{mine.map((x) => <A key={x.id} to={url(x)} className="line"><span className="sb6 grow">{x.title}</span><span className="mu sm">{progress(x).text}</span></A>)}</>}</section>
        <section className="sheet pad"><T as="h2">Settings</T><div style={{ marginTop: 6 }}>
          <Set i={<LockSimple size={22} weight="bold" />} a="Who can come in" b={L('Two emails, {a} and {b}', { a: nameOf('a'), b: nameOf('b') })}><span className="chip"><W>Locked</W></span></Set>
          <Set i={<CalendarPlus size={22} weight="bold" />} a="Sunday check-in" b={L('Put it in Google Calendar, every Sunday at 19:00')}><a className="btn s o" target="_blank" rel="noopener noreferrer" href={`https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: 'Sunday check-in', dates: `${thisYear}0103T190000/${thisYear}0103T191500`, recur: 'RRULE:FREQ=WEEKLY;BYDAY=SU', details: typeof location === 'undefined' ? '' : `${location.origin}/check-in` })}`}><W>Add</W></a></Set>
          <Set i={<PencilSimpleLine size={22} weight="bold" />} a="Rename the hub" b={L('Every button, tab and heading, in your words')}><button className="btn s o" onClick={() => setRename(true)}><W>Rename</W></button></Set>
          <Set i={<DownloadSimple size={22} weight="bold" />} a="Download everything" b={L('One Excel file with goals, tasks and money')}><button className="btn s o" onClick={() => everything(nameOf)}><W>Download</W></button></Set>
          <Set i={<SignOut size={22} weight="bold" />} a="Sign out" b={L('On this device only. You are {name}.', { name: person(me).name })}><button className="btn s o" onClick={leave}><W>Sign out</W></button></Set></div></section>
      </div>
    </main>
  );
}
const Set = ({ i, a, b, children }: { i: ReactNode; a: string; b: string; children: ReactNode }) => <div className="line">{i}<div className="grow"><h4>{L(a)}</h4><div className="mu sm">{b}</div></div>{children}</div>;
