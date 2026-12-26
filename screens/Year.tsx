'use client';
import { YEAR } from '@/lib/env';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { ArrowRight, Plus } from '@phosphor-icons/react';
import { eur, month } from '@/lib/money';
import { active, checkins, flagOf, inWeek, mainGoal, planted, progress, thisWeek, waiting } from '@/lib/model';
import { all, type Item } from '@/lib/store';
import { MONTHS, monthIx, plus, say, today, weekName, WEEKS, within, ym } from '@/lib/year';
import { A, art, Av, Bar, cut, go, nameOf, person } from '@/ui/kit';
import { Valley, spot, summit, usePhone, walk, type Spot } from '@/ui/valley';
import { L, T, W } from '@/ui/words';
import { TaskLine } from './Tasks';
import { url } from './Goals';
import { Score } from './Health';

const MC = ['#0f4a43', '#2c8a57', '#8cbf4f', '#ffc83d', '#ff8fb0', '#ffb3c4', '#f26a3d', '#1b7fa6', '#4fb0cf', '#49b3a0', '#ff9db4', '#fffdf8'];
const SIDE = [-1.3, 1.35, -2.6, 2.6, -3.8, 3.8];

export default function Year() {
  const now = monthIx(today());
  const [look, setLook] = useState(now);
  const [open, setOpen] = useState<string | null>(null);
  const phone = usePhone();
  const main = mainGoal('both');
  // main goals stand closest to the path, the others beside them and a little smaller
  const flags = [...active(), ...planted()].filter((g) => g !== main && g.month !== undefined).sort((a, b) => Number(!!b.main) - Number(!!a.main));
  const nPlanted = planted().length, sundays = checkins().length;
  const upcoming = flags.filter((g) => g.status !== 'planted' && g.month >= now).sort((a, b) => a.month - b.month);
  const speaking = new Set(look === now ? upcoming.slice(0, phone ? 1 : 2).map((g) => g.id) : flags.filter((g) => g.month === look).slice(0, phone ? 1 : 2).map((g) => g.id));
  const room = phone ? 4 : SIDE.length;
  const money = started();
  const steps = [!!main, !!mainGoal('a') && !!mainGoal('b'), money];
  const setup = steps.some((s) => !s);

  const page = useRef<HTMLElement>(null);
  useTidy(page, `${look} ${open} ${phone} ${flags.map((g) => g.id + g.title + g.month).join()} ${main?.title}`);

  return (
    <main className="year" ref={page} onClick={() => setOpen(null)}>
      <Valley month={look}>{(k) => {
        const seen: Record<number, number> = {};
        return (
          <>
            {flags.map((g) => {
              const i = (seen[g.month] = (seen[g.month] ?? -1) + 1), of = flags.filter((x) => x.month === g.month).length;
              if (of > room && i >= room) return null;
              const s = spot(k, g.month, SIDE[i % SIDE.length] * (k === 'p' ? 0.75 : 1));
              if (of > room && i === room - 1) return <Rest key={g.id} s={s} n={of - i} m={g.month} dim={look !== now && g.month !== look} />;
              return <Flag key={g.id} g={g} s={s} say={speaking.has(g.id) && open === null} dim={look !== now && g.month !== look} high={of > 2} open={open === g.id} set={() => setOpen(open === g.id ? null : g.id)} left={k === 'p' ? s.x > 45 : i % 2 === 0 ? s.x > 25 : s.x > 68} />;
            })}
            <Walkers s={walk(k, sundays, WEEKS)} text={sundays ? L('You two are here') : L('You two start here')} sub={sundays ? L('Sunday {n} of {of}', { n: sundays, of: WEEKS }) : L('1 January')} />
            <Top s={summit(k)} g={main} phone={k === 'p'} />
          </>
        );
      }}</Valley>
      <header className="yhead">
        <h1 key={look} className="turn">{MONTHS[look]}</h1>
        {look !== now
          ? <p>{look > now ? L('Looking ahead.') : L('Looking back.')} {monthLine(flags, look)} <button className="link inline" onClick={() => setLook(now)}><W>Back to today</W></button></p>
          : nPlanted + upcoming.length === 0
            ? <T as="p">Your valley is blank paper. Every month you live through gets its colour.</T>
            : nPlanted === 0 ? <T as="p" v={{ m: upcoming.length }}>{'Flags in sight: {m}. The summit is 31 December.'}</T> : <T as="p" v={{ n: nPlanted, m: upcoming.length }}>{'Flags planted: {n}, in sight: {m}. The summit is 31 December.'}</T>}
        <div className="strip" role="group" aria-label={L('Months')}>
          {MONTHS.map((m, i) => <button key={m} aria-label={m} title={m} aria-pressed={i === look} className={i === look ? 'cur' : ''} style={{ background: i <= now ? MC[i] : '#ffffffa0', color: i <= now && [0, 1, 7].includes(i) ? '#fff' : '#123b3a' }} onClick={() => setLook(i)}>{m[0]}</button>)}
        </div>
      </header>
      <section className="deck">
        {setup ? <Setup steps={steps} /> : <Week />}
        <MoneyCard ready={money} />
        <Sunday />
        {setup && inWeek().length > 0 && <Week />}
      </section>
    </main>
  );
}
export const started = () => all('account').length > 0 || all('recur').length > 0 || all('entry').length > 0;
/** Labels on the hills make room for each other: each keeps its place, moves aside a little, or waits until its flag is touched. */
function useTidy(page: RefObject<HTMLElement | null>, when: string) {
  useEffect(() => {
    const root = page.current;
    if (!root) return;
    const run = () => {
      const box = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
      type B = ReturnType<typeof box>;
      const hit = (a: B, b: B) => a.l < b.r + 8 && b.l < a.r + 8 && a.t < b.b + 8 && b.t < a.b + 8;
      const tags = [...root.querySelectorAll<HTMLElement>('.pin.top > .tag, .pin.walkers > .tag, .pin.says > .tag')].sort((a, b) => rank(a) - rank(b));
      tags.forEach((t) => { t.style.translate = ''; t.classList.remove('mute'); });
      const taken: { own?: Element | null; b: B }[] = [...root.querySelectorAll('.yhead h1, .yhead p, .strip, .deck > *'), ...document.querySelectorAll('.nav .l, .nav .me2')].map((e) => ({ b: box(e) })).filter((x) => x.b.r > x.b.l);
      for (const e of root.querySelectorAll('.pin.top .flag, .pin.says .flag, .walkers > img')) taken.push({ own: e.closest('.pin'), b: box(e) });
      const land = box(root.querySelector('.land')!);
      for (const t of tags) {
        const pin = t.closest('.pin'), b = box(t), mark = pin?.querySelector('.flag, img'), f = mark ? box(mark) : b, w = b.r - b.l;
        const flip = (b.l + b.r) / 2 > (f.l + f.r) / 2 ? f.l - 8 - w - b.l : f.r + 8 - b.l;
        const tries = [0, flip].flatMap((x) => Array.from({ length: 19 }, (_, i) => (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 16).map((y) => ({ x, y, cost: Math.abs(y) + (x ? 40 : 0) }))).sort((p, q) => p.cost - q.cost);
        const ok = tries.find(({ x, y }) => { const n = { l: b.l + x, r: b.r + x, t: b.t + y, b: b.b + y }; return n.l >= land.l + 8 && n.r <= land.r - 8 && n.t >= land.t + 8 && !taken.some((o) => !(o.own && o.own === pin) && hit(n, o.b)); });
        if (!ok) { if (rank(t) === 2) t.classList.add('mute'); else taken.push({ b }); continue; }
        if (ok.x || ok.y) t.style.translate = `${Math.round(ok.x)}px ${Math.round(ok.y)}px`;
        taken.push({ b: { l: b.l + ok.x, r: b.r + ok.x, t: b.t + ok.y, b: b.b + ok.y } });
      }
    };
    run();
    // once more when the letters have arrived and the month has finished turning
    const later = setTimeout(run, 520), size = new ResizeObserver(run);
    size.observe(root);
    return () => { clearTimeout(later); size.disconnect(); };
  }, [page, when]);
}
const rank = (t: Element) => (t.parentElement?.classList.contains('top') ? 0 : t.parentElement?.classList.contains('walkers') ? 1 : 2);
const monthLine = (flags: Item[], m: number) => { const n = flags.filter((g) => g.month === m).length; return n === 0 ? L('No flags on this hill yet.') : n === 1 ? L('One flag on this hill.') : L('{n} flags on this hill.', { n }); };
const place = (s: Spot, w: number) => ({ left: `${s.x}%`, top: `${s.y}%`, width: `${s.u * w}%` });

function Flag({ g, s, say: talk, dim, high, open, set, left }: { g: Item; s: Spot; say: boolean; dim: boolean; high: boolean; open: boolean; set: () => void; left: boolean }) {
  const p = progress(g);
  return (
    <div className={`pin ${open ? 'open' : ''} ${dim ? 'dim' : ''} ${left ? 'left' : ''} ${high ? 'high' : ''} ${talk ? 'says' : ''}`} style={place(s, g.main ? 0.82 : 0.62)}>
      <button className="flag" aria-label={`${g.title}, ${MONTHS[g.month]}`} aria-expanded={open} onClick={(e) => { e.stopPropagation(); set(); }}><img src={cut(flagOf(g))} alt="" />{g.status === 'planted' && <i className="done" />}</button>
      {!open && <div className={`tag ${talk ? 'talk' : ''}`}>{g.title}<small>{g.status === 'planted' ? L('Planted') : MONTHS[g.month]}</small></div>}
      {open && (
        <div className="card sheet" onClick={(e) => e.stopPropagation()}>
          <img className="pic" src={art(g.sphere)} alt="" />
          <div className="in"><h3>{g.title}</h3><div className="f sb sm sb6"><span>{p.text}</span><span className="mu">{MONTHS[g.month]}</span></div><Bar p={p.p} c="#f26a3d" /><A to={url(g)} className="btn s"><W>Open goal</W></A></div>
        </div>
      )}
    </div>
  );
}
/** More flags than the hill can hold: the others are one tap away. */
const Rest = ({ s, n, m, dim }: { s: Spot; n: number; m: number; dim: boolean }) => <div className={`pin rest ${dim ? 'dim' : ''}`} style={place(s, 0.62)}><A to="/goals" className="n" label={L('{n} more in {month}', { n, month: MONTHS[m] })}>+{n}</A></div>;
function Walkers({ s, text, sub }: { s: Spot; text: string; sub: string }) {
  return <div className="pin walkers" style={place(s, 0.92)}><img src={cut('pair')} alt="" /><div className="tag talk">{text}<small>{sub}</small></div></div>;
}
function Top({ s, g, phone }: { s: Spot; g?: Item; phone: boolean }) {
  return (
    <div className="pin top" style={place(s, phone ? 0.95 : 1.1)}>
      {g && <A to={url(g)} className="flag" label={g.title}><img src={cut('flagR')} alt="" /></A>}
      <A to={g ? url(g) : '/goals/new?main=both'} className="tag talk">{g ? g.title : L('Our one goal for {y}', { y: YEAR })}<small className={g ? '' : 'gr sb6'}>{g ? `${L('Our one goal')}, ${progress(g).text}` : L('Write it on the summit')}</small></A>
    </div>
  );
}

function Setup({ steps }: { steps: boolean[] }) {
  const list: [string, string, string, string][] = [
    ['Write your shared goal', 'It goes on the summit', '/goals/new?main=both', 'Write it'],
    ['Pick one main goal each', 'One flag for {a}, one for {b}', mainGoal('a') ? '/goals/new?main=b' : '/goals/new?main=a', 'Pick it'],
    ['Tell the hub what comes in and goes out', 'Salary, rent, the bills that repeat', '/money', 'Open'],
  ];
  const next = steps.indexOf(false);
  return (
    <div className="sheet wide">
      <T as="h3">Three steps to start</T>
      <ol className="steps3">{list.map(([a, b, to, w], i) => (
        <li key={a} className={steps[i] ? 'ok' : ''}><span className="gl num">{i + 1}</span><div className="grow"><T as="h4">{a}</T><T className="mu sm" as="div" v={{ a: person('a').name, b: person('b').name }}>{b}</T></div>
          {steps[i] ? <span className="gr sb6 sm">{L('Done')}</span> : <A to={to} className={`btn s ${i === next ? '' : 'o'}`}><W>{w}</W></A>}</li>
      ))}</ol>
    </div>
  );
}
function Week() {
  const mine = inWeek();
  return (
    <div className="sheet wide">
      <div className="f sb"><T as="h3">This week</T><A to="/tasks" className="gr sb6 f gap6"><W>All tasks</W><ArrowRight size={16} weight="bold" /></A></div>
      {mine.length === 0
        ? <><T as="p" className="mu" style={{ marginTop: 8 }}>Three small things each. Small enough to finish by Sunday.</T><button className="link" style={{ marginTop: 10 }} onClick={() => go('/tasks')}><Plus size={17} weight="bold" /><W>Choose them</W></button></>
        : <div className="two">{(['a', 'b'] as const).map((w) => <div key={w}>{mine.filter((t) => t.who === w).map((t) => <TaskLine key={t.id} t={t} />)}</div>)}</div>}
      {waiting().length > 0 && mine.length > 0 && <A to="/tasks" className="mu sm">{L('{n} more are waiting', { n: waiting().length })}</A>}
    </div>
  );
}
function MoneyCard({ ready }: { ready: boolean }) {
  const m = month(all, ym(today()));
  const part = (g: string) => m.rows.filter((r) => r.group === g).reduce((s, r) => s + Math.max(r.plan, r.fact), 0) / Math.max(1, m.inAll) * 100;
  const kinds = [['bills', '#1b7fa6', 'Bills'], ['life', '#ff8fb0', 'Life'], ['debts', '#ffc83d', 'Debts'], ['jars', '#2c9a5d', 'Jars']] as const;
  return (
    <div className="sheet">
      <T as="h3" v={{ month: MONTHS[monthIx(today())] }}>{'Money in {month}'}</T>
      {!ready ? <><T as="p" className="mu" style={{ margin: '10px 0 14px' }}>Nothing here yet. Add the first income and the free money shows up.</T><div className="bar" style={{ height: 22 }} /><button className="link" style={{ marginTop: 12 }} onClick={() => go('/money')}><Plus size={17} weight="bold" /><W>Add first income</W></button></>
        : <A to="/money" className="block"><div className="f sb n sb6" style={{ margin: '12px 0 9px' }}><span>{L('In')} {eur(m.inAll)}</span><span>{L('Out')} {eur(m.outAll)}</span><span className={m.free < 0 ? 'rd' : 'gr'}>{L('Free')} {eur(m.free)}</span></div>
          <Bar h={26} p={kinds.map(([g]) => part(g))} c={kinds.map((k) => k[1])} />
          <div className="keys">{kinds.filter(([g]) => part(g) > 0).map(([, c, t]) => <span key={t}><i style={{ background: c }} />{L(t)}</span>)}</div></A>}
      {ready && <A to="/money#health" className="block"><Score /></A>}
    </div>
  );
}
function Sunday() {
  const w = thisWeek(), done = checkins().some((c) => c.id === `checkin:${w}`), day = within(plus(w, 6)), first = checkins().length === 0;
  return (
    <A to="/check-in" className="sheet sun">
      <h3>{L(done ? 'Check-in is done' : first ? 'First check-in' : 'Sunday check-in')}</h3>
      <p>{done ? L('Next one on Sunday, {day}.', { day: say(plus(w, 13)) }) : L('Sunday, {day}. Ten minutes together.', { day: say(day) })}</p>
      <span className="who2">{checkins().length ? L('Then you both walk one step up') : weekName(w)}</span>
    </A>
  );
}
export { nameOf, Av };
