'use client';
import { CheckSquare, FlagBanner, Gift, Mountains, Plus, Sailboat, X } from '@phosphor-icons/react';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { BASE, DEMO, NAME, REPO } from '@/lib/env';
import { hush, open, restart, useHub } from '@/lib/store';
import { leave } from '@/lib/browser';
import { A, Av, go, Me, person, type Who } from '@/ui/kit';
import { L, originals, renamed, setRename, useRename, W } from '@/ui/words';
import { AddAny } from './Add';
import Checkin from './Checkin';
import Goals, { Goal, NewGoal } from './Goals';
import Import from './Import';
import Money, { Ahead, Harbour, Profit } from './Money';
import Papers from './Papers';
import Profile from './Profile';
import Tasks from './Tasks';
import Wishlist from './Wishlist';
import Year from './Year';

const NAV = [['/', 'Year'], ['/goals', 'Goals'], ['/tasks', 'Tasks'], ['/money', 'Money'], ['/wishlist', 'Wishlist']] as const;
export default function Hub({ who }: { who: Who }) {
  const { ready, toast, late } = useHub(), at = usePathname() ?? '/', rename = useRename();
  const [plus, setPlus] = useState(false);
  useEffect(() => open(), []);
  const [a = '', b] = at.split('/').filter(Boolean);
  const bare = a === 'check-in' || (a === 'goals' && b === 'new');
  useEffect(() => { document.title = a ? `${({ goals: 'Goals', tasks: 'Tasks', papers: 'Papers', money: 'Money', wishlist: 'Wishlist', me: b === 'a' || b === 'b' ? person(b).name : '' } as Record<string, string>)[a] ?? 'Check-in'}, ${NAME}` : NAME; }, [a, b, ready]);
  if (!ready) return <main className="wait"><img src={`${BASE}/cut/pair.webp`} alt="" /><p className="gl">Opening the valley</p></main>;
  const on = (to: string) => (to === '/' ? !a : to === `/${a}` || (to === '/tasks' && a === 'papers'));
  return (
    <Me.Provider value={who}>
      <Screen key={`${a}/${a === 'money' || a === 'goals' || a === 'me' ? b ?? '' : ''}`} a={a} b={b} />
      {!bare && <nav className={`nav ${a === 'me' && b !== undefined && ['#123b3a', '#1b7fa6', '#d9432a', '#2c9a5d'].includes(person(b === 'b' ? 'b' : 'a').color) ? 'light' : ''}`} aria-label={L('Main')}>
        <div className="l">{NAV.map(([to, t]) => <A key={to} to={to} className={on(to) ? 'on' : ''}><W>{t}</W></A>)}</div>
        <div className="f me2"><A to="/wishlist" className="onlyphone gift" label={L('Wishlist')}><Gift size={22} weight="bold" /></A>{(['a', 'b'] as const).map((w) => <A key={w} to={`/me/${w}`} label={person(w).name}><Av w={w} /></A>)}</div></nav>}
      {!bare && <nav className="mnav" aria-label={L('Main')}><Tab to="/" on={on('/')} t="Year" i={(w) => <Mountains size={24} weight={w} />} /><Tab to="/goals" on={on('/goals')} t="Goals" i={(w) => <FlagBanner size={24} weight={w} />} /><button aria-label={L('Add')} className="plus" onClick={() => setPlus(true)}><Plus size={24} weight="bold" color="#fff" /></button><Tab to="/tasks" on={on('/tasks')} t="Tasks" i={(w) => <CheckSquare size={24} weight={w} />} /><Tab to="/money" on={on('/money')} t="Money" i={(w) => <Sailboat size={24} weight={w} />} /></nav>}
      {DEMO && !bare && <Demo />}
      {plus && <AddAny close={() => setPlus(false)} />}
      <div className="toasts" aria-live="polite">
        {late && <div className="toast late">{L('Not saved yet, trying again. Keep this page open.')}</div>}
        {toast && <div key={toast.key} className="toast">{L(toast.text)}{toast.undo && <button onClick={() => { const u = toast.undo!; hush(); u(); }}>{L('Undo')}</button>}</div>}
        {rename && <div className="toast rnbar"><span>{L('Tap any word and write your own')}</span>{renamed() > 0 && <button onClick={originals}>{L('Bring back the original words')}</button>}<button className="btn s w" onClick={() => setRename(false)}>{L('Done')}</button></div>}
      </div>
    </Me.Provider>
  );
}
const Tab = ({ to, on, t, i }: { to: string; on: boolean; t: string; i: (w: 'fill' | 'bold') => ReactNode }) => <A to={to} className={on ? 'on' : ''}>{i(on ? 'fill' : 'bold')}<span><W>{t}</W></span></A>;
/** Says where you are, and offers a clean start. Only the demo has it. */
function Demo() {
  const [on, setOn] = useState(true);
  if (!on) return null;
  return (
    <aside className="demo" aria-label="Demo"><span><b>This is a demo.</b> Robin and Sam are made up.<i> Change anything, it stays in your browser.</i></span>
      <span className="f gap10"><button onClick={() => { restart(false); go('/'); }}>Start over</button><button onClick={() => { restart(true); go('/'); }}>Empty it</button>{REPO && <a href={REPO} target="_blank" rel="noopener">Make your own</a>}<button aria-label="Hide" onClick={() => setOn(false)}><X size={16} weight="bold" /></button></span></aside>
  );
}
function Screen({ a, b }: { a: string; b?: string }) {
  useHub();
  if (!a) return <Year />;
  if (a === 'goals') return b === 'new' ? <NewGoal /> : b ? <Goal id={b} /> : <Goals />;
  if (a === 'tasks') return <Tasks />;
  if (a === 'papers') return <Papers id={b} />;
  if (a === 'money') return b === 'profit' ? <Profit /> : b === 'year' ? <Ahead /> : b === 'debts' ? <Harbour /> : b === 'import' ? <Import /> : <Money />;
  if (a === 'wishlist') return <Wishlist />;
  if (a === 'check-in') return <Checkin />;
  if (a === 'me' && (b === 'a' || b === 'b')) return <Profile who={b} leave={() => (DEMO ? location.assign(`${BASE}/`) : void leave())} />;
  return <Year />;
}
