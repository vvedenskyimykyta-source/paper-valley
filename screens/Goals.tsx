'use client';
import { YEAR } from '@/lib/env';
import { useRef, useState, type ReactNode } from 'react';
import { ArrowsClockwise, CalendarBlank, CaretDown, ChartBar, Check, CheckCircle, DotsThree, Gift, Image as Pic, PencilSimple, Plus, Steps, Trash, X } from '@phosphor-icons/react';
import { active, barColor, flagOf, goals, mainGoal, planted, progress, sphere, spheres, stepsOf, type Sphere } from '@/lib/model';
import { act, add, all, drop, get, set, type Item } from '@/lib/store';
import { MONTHS, monthIx, plus, short, thisYear, today, weekNo, weekOf, WEEKS } from '@/lib/year';
import { A, AddLine, AddPhoto, art, Av, Back, Bar, Chips, Choose, Close, cut, DatePick, go, Modal, MonthPick, Months, nameOf, nextWho, Num, person, Photo, Pop, Row, Sum, Tick, type Who } from '@/ui/kit';
import { Edit, L, T, W } from '@/ui/words';
import { inWeek, MAX_WEEK, thisWeek } from '@/lib/model';

export const short6 = (id: string) => id.slice(id.indexOf(':') + 1);
export const url = (g: Item) => `/goals/${short6(g.id)}`;
const whoList = (): ['both' | 'a' | 'b', string][] => [['both', L('Ours')], ['a', person('a').name], ['b', person('b').name]];
const possessive = (n: string) => `${n}’s`;

/* ================= all goals ================= */
export default function Goals() {
  const [who, setWho] = useState<'all' | 'both' | 'a' | 'b'>('all');
  const mains = (['both', 'a', 'b'] as const).map((o) => mainGoal(o));
  const three = mains.every(Boolean), n = active().length;
  const others = goals().filter((g) => !mains.includes(g) && (who === 'all' || (g.owner ?? 'both') === who)).sort((x, y) => (x.month ?? 12) - (y.month ?? 12));
  const [place, setPlace] = useState('all');
  const lived = spheres().map((s) => ({ ...s, n: others.filter((g) => g.sphere === s.id).length })).filter((s) => s.n);
  const here = lived.find((s) => s.id === place), rest = here ? others.filter((g) => g.sphere === here.id) : others;
  const quiet = spheres().filter((s) => !goals().some((g) => g.sphere === s.id));
  const aside = all('goal').filter((g) => g.status === 'someday' || g.status === 'let go');
  return (
    <main className="page sky">
      <div className="head">
        <div><T as="h1" v={{ y: YEAR }}>{'Goals for {y}'}</T>
          {three ? <T as="p" v={{ n }}>{'{n} goals on the way. The main ones lead, and you can add as many others as you like.'}</T> : <T as="p">Start with three flags. The other places in the valley open once these are written.</T>}</div>
        {three && <div className="f wrap gap10"><Chips paper v={who} set={setWho} list={[['all', L('All')], ...whoList()]} /><button className="btn co" onClick={() => go('/goals/new')}><Plus size={18} weight="bold" /><W>New goal</W></button></div>}
      </div>
      <div className="mains">
        {(['both', 'a', 'b'] as const).map((o, i) => mains[i] ? <MainCard key={o} g={mains[i]!} o={o} /> : <EmptyMain key={o} o={o} />)}
      </div>
      {three && others.length > 0 && <><T as="h3" className="hh">The rest of the valley</T>
        {lived.length > 1 && <div className="inplace"><Chips paper v={here?.id ?? 'all'} set={setPlace} list={[['all', L('All {n}', { n: others.length })], ...lived.map((s) => [s.id, `${s.name} ${s.n}`] as [string, string])]} /></div>}
        <div className="cards4">{rest.map((g) => <Card key={g.id} g={g} />)}
          <A to={`/goals/new${here ? `?sphere=${here.id}` : ''}`} className="another"><Plus size={20} weight="bold" />{here ? L('Another one in {place}', { place: here.name }) : <W>Another goal</W>}</A></div></>}
      {(!three || quiet.length > 0) && <>
        <T as="h3" className="hh">{three ? 'Still blank paper' : 'Eight places for everything else'}</T>
        <div className={three ? 'cards4' : 'cards8'}>{(three ? quiet : spheres()).map((s) => <Place key={s.id} s={s} open={three} />)}</div></>}
      {aside.length > 0 && <><T as="h3" className="hh">Later, or let go</T>
        <div className="sheet pad">{aside.map((g) => <div key={g.id} className="line"><Edit className="sb6 grow" v={g.title} set={(t) => t && act('Name saved', () => set(g.id, { title: t }))} /><span className="mu sm">{g.status === 'someday' ? L('Later') : L('Let go')}</span><button className="btn s o" onClick={() => act('The goal is back', () => set(g.id, { status: 'active' }))}><W>Bring it back</W></button></div>)}</div></>}
    </main>
  );
}
function MainCard({ g, o }: { g: Item; o: 'both' | Who }) {
  const p = progress(g);
  return (
    <A to={url(g)} className="sheet gcard mainc">
      <Cover g={g} /><img className="onflag" src={cut(flagOf(g))} alt="" />
      <div className="in"><div className="sm sb6 mu">{o === 'both' ? L('Our main goal') : L('{name}’s main goal', { name: person(o).name })}</div><h2>{g.title}</h2>
        <div className="f sb sm sb6 n"><span>{p.text}</span><span className="mu">{MONTHS[g.month ?? 11]}</span></div><Bar p={p.p} c={barColor(g)} h={16} /></div>
    </A>
  );
}
const Cover = ({ g }: { g: Item }) => (g.photo ? <Photo path={g.photo} className="cover" /> : <img className="cover" src={art(g.sphere)} alt="" />);
function EmptyMain({ o }: { o: 'both' | Who }) {
  const n = o === 'both' ? '' : person(o).name;
  return (
    <section className="sheet emptymain">
      {o === 'both' ? <T as="h2">Your shared goal</T> : <h2>{L('{name}’s goal', { name: n })}</h2>}
      <T as="p" className="mu">{o === 'both' ? 'The one thing you both want by 31 December.' : 'One goal that is only yours.'}</T>
      <A to={`/goals/new?main=${o}`} className={`btn ${o === 'both' ? '' : 'o'}`}>{o === 'both' ? <W>Write our goal</W> : L('Write {name}’s goal', { name: n })}</A>
      <div className="stand"><img src={cut(o === 'both' ? 'pair' : o === 'a' ? 'one' : 'two')} alt="" /><img src={cut(o === 'both' ? 'flagR' : o === 'a' ? 'flagB' : 'flagY')} alt="" /></div>
    </section>
  );
}
function Card({ g }: { g: Item }) {
  const p = progress(g);
  return <A to={url(g)} className="sheet gcard"><Cover g={g} /><span className="corner"><Av w={g.owner} x /></span><div className="in"><h4>{g.title}</h4><div className="f sb sm n"><span className="sb6">{p.text}</span><span className="mu">{g.month === undefined ? '' : MONTHS[g.month]}</span></div><Bar p={p.p} c={barColor(g)} /></div></A>;
}
function Place({ s, open }: { s: Sphere; open: boolean }) {
  const save = (p: Record<string, any>) => act('Saved', () => set(`sphere:${s.id}`, p, 'sphere'));
  return (
    <section className="sheet gcard placec"><img className="cover" src={art(`${s.id}-0`)} alt="" />
      <div className="in"><Edit as="h3" v={s.name} set={(t) => t && save({ name: t })} /><Edit as="p" className="mu sm" v={s.note} set={(t) => save({ note: t || null })} multi />
        {open && <A to={`/goals/new?sphere=${s.id}`} className="gr sb6 sm f gap6"><Plus size={15} weight="bold" /><W>Plant a goal here</W></A>}</div>
    </section>
  );
}

/* ================= a new goal ================= */
const TYPES: [string, string, string, ReactNode][] = [
  ['steps', 'Steps', 'A few things to do in order', <Steps key="1" size={22} weight="bold" />],
  ['number', 'Number', 'Kilos, euros, books', <ChartBar key="2" size={22} weight="bold" />],
  ['habit', 'Habit', 'Something every week', <ArrowsClockwise key="3" size={22} weight="bold" />],
  ['once', 'Once', 'Done or not done', <CheckCircle key="4" size={22} weight="bold" />],
];
export function NewGoal() {
  const q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
  const asked = q.get('main') as 'both' | Who | null;
  const missing = (['both', 'a', 'b'] as const).find((o) => !mainGoal(o));
  const main = asked && !mainGoal(asked) ? asked : missing ?? null;
  const [d, setD] = useState<Record<string, any>>({ title: '', sphere: q.get('sphere') ?? (main ? 'money' : 'travel'), themes: [], type: 'steps', owner: main ?? 'both', month: main ? 11 : Math.min(11, monthIx(today()) + 3), reward: '' });
  const put = (p: Record<string, any>) => setD((x) => ({ ...x, ...p }));
  const s = sphere(d.sphere), title = useRef<HTMLInputElement>(null);
  const ok = d.title.trim();
  const save = (more = false) => {
    if (!ok) return;
    let id = '';
    act('The flag is on its hill', () => { id = add('goal', { ...d, title: d.title.trim(), reward: d.reward.trim() || null, main: main ? true : null, status: 'active', ...(d.type === 'number' ? { start: 0, current: 0 } : {}), ...(d.type === 'habit' ? { weeks: d.weeks ?? WEEKS } : {}) }); });
    if (!more) return go(url({ id } as Item), true);
    put({ title: '', reward: '', targetText: '', target: 0 });
    title.current?.focus();
  };
  const back = () => (history.length > 1 ? history.back() : go('/goals'));
  return (
    <main className="newgoal">
      <form className="nform" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="f sb"><h2>{main === 'both' ? L('Your shared goal') : main ? L('{name}’s main goal', { name: person(main).name }) : L('New goal')}</h2><button type="button" className="ico" aria-label="Close" onClick={back}><X size={24} weight="bold" /></button></div>
        <label className="lb"><W>What do you want to have by the end?</W><input className="inp bigi" ref={title} autoFocus value={d.title} maxLength={90} onChange={(e) => put({ title: e.target.value })} placeholder={L('In your own words')} /></label>
        <div className="lb"><W>Where in the valley does it live?</W></div>
        <div className="places">{spheres().map((x) => <button type="button" key={x.id} className={x.id === d.sphere ? 'on' : ''} aria-pressed={x.id === d.sphere} onClick={() => put({ sphere: x.id, themes: [] })}><img src={art(x.id)} alt="" />{x.name}</button>)}</div>
        <Themes key={s.id} s={s} v={d.themes} set={(t) => put({ themes: t })} draft />
        <div className="lb"><W>How will you see it moving?</W></div>
        <div className="types">{TYPES.map(([k, a, b, i]) => <button type="button" key={k} className={d.type === k ? 'on' : ''} aria-pressed={d.type === k} onClick={() => put({ type: k })}>{i}<b>{L(a)}</b><span className="sm">{L(b)}</span></button>)}</div>
        {d.type === 'number' && <div className="f gap10 wrap" style={{ marginTop: 12 }}>
          <label className="lb in1"><W>Get to</W><input className="inp" inputMode="decimal" value={d.targetText ?? ''} onChange={(e) => put({ targetText: e.target.value, target: Number(e.target.value.replace(',', '.')) || 0 })} placeholder="12" /></label>
          <label className="lb in1"><W>Of what</W><input className="inp" value={d.unit ?? ''} onChange={(e) => put({ unit: e.target.value })} placeholder={L('books, km, kg')} /></label></div>}
        <div className="two2">
          {!main && <div><div className="lb"><W>Whose goal is it?</W></div><Chips v={d.owner} set={(o) => put({ owner: o })} list={whoList()} /></div>}
          <div><div className="lb"><W>When do you want to be there?</W></div><Months v={d.month} set={(m) => put({ month: m })} /></div>
        </div>
        <label className="lb"><W>Free reward when the flag is planted</W><input className="inp" value={d.reward} maxLength={120} onChange={(e) => put({ reward: e.target.value })} placeholder={L('A whole Sunday without phones')} /></label>
        <div className="f sb wrap gap10" style={{ marginTop: 24 }}><T className="mu">You can change every word later.</T><div className="f wrap gap10">{!main && <button type="button" className="btn o" disabled={!ok} onClick={() => save(true)}><W>Plant and add another</W></button>}<button className="btn co" disabled={!ok}><W>Plant this goal</W></button></div></div>
      </form>
      <aside><img src={d.type ? art(d.sphere) : ''} alt="" /><div className="stand2"><div className="tag talk">{d.title || L('Your goal')}<small>{nameOf(d.owner)}, {MONTHS[d.month]}</small></div><img src={cut(flagOf(d as Item))} alt="" /></div></aside>
    </main>
  );
}
/** Tags of a place. Renaming or removing one also changes every goal that wears it. */
function Themes({ s, v = [], set: put, draft }: { s: Sphere; v?: string[]; set: (t: string[]) => void; draft?: boolean }) {
  const [adding, setAdding] = useState(false), [fix, setFix] = useState(false);
  const change = (old: string, name: string | null) => {
    const next = (a: string[]) => [...new Set(a.flatMap((x) => (x !== old ? [x] : name ? [name] : [])))];
    act(name ? 'Tag renamed' : 'Tag removed', () => {
      set(`sphere:${s.id}`, { themes: next(s.themes) }, 'sphere');
      for (const g of all('goal')) if (g.sphere === s.id && g.themes?.includes(old)) set(g.id, { themes: next(g.themes) });
    });
    if (draft) put(next(v));
  };
  if (fix) return (
    <div className="tagfix">
      {s.themes.map((t) => <div key={t} className="line"><Edit className="sb6 grow" v={t} set={(x) => x !== t && change(t, x || null)} /><button type="button" className="ico small" aria-label={L('Remove {name}', { name: t })} onClick={() => change(t, null)}><Trash size={17} weight="bold" color="#4b6968" /></button></div>)}
      <div className="f sb wrap gap10" style={{ marginTop: 12 }}><T className="mu sm">Tap a tag to rename it.</T><button type="button" className="btn s" onClick={() => setFix(false)}><W>Done</W></button></div>
    </div>
  );
  return (
    <div className="chips" style={{ marginTop: 14 }}>
      {s.themes.map((t) => <button type="button" key={t} className={`chip ${v.includes(t) ? 'on' : ''}`} aria-pressed={v.includes(t)} onClick={() => put(v.includes(t) ? v.filter((x) => x !== t) : [...v, t])}>{t}</button>)}
      {adding ? <Edit className="chip" start ph={L('Tag')} onEnd={() => setAdding(false)} set={(t) => { if (t && !s.themes.includes(t)) { act('Tag added', () => set(`sphere:${s.id}`, { themes: [...s.themes, t] }, 'sphere')); put([...v, t]); } }} />
        : <button type="button" className="chip bare2" onClick={() => setAdding(true)}><Plus size={15} weight="bold" /><W>Tag</W></button>}
      {s.themes.length > 0 && <button type="button" className="chip bare2" onClick={() => setFix(true)}><PencilSimple size={15} weight="bold" /><W>Edit tags</W></button>}
    </div>
  );
}

/* ================= one goal ================= */
export function Goal({ id }: { id: string }) {
  const g = get(`goal:${id}`);
  const [party, setParty] = useState(false);
  if (!g) return <main className="page sky"><div className="head"><div><T as="h1">This goal is not here</T><p><A to="/goals" className="gr sb6"><W>Back to all goals</W></A></p></div></div></main>;
  const p = progress(g), s = sphere(g.sphere);
  const save = (patch: Record<string, any>, t = 'Saved, you both see it') => act(L(t), () => set(g.id, patch));
  const steps = stepsOf(g.id);
  return (
    <main className="goal">
      <div className="climb"><img src={g.photo ? undefined : art('climb')} alt="" hidden={!!g.photo} />{g.photo && <Photo path={g.photo} className="ph" />}
        {!g.photo && <Trail g={g} steps={steps} />}
      </div>
      <div className="gtitle"><Back to="/goals" /><Edit as="h1" big multi={false} v={g.title} set={(t) => t && save({ title: t }, 'New name saved, you both see it')} />
        {(p.full || g.status === 'planted') && <button className="btn co" onClick={() => setParty(true)}>{g.status === 'planted' ? <W>See the day it was planted</W> : <W>Plant the flag</W>}</button>}</div>
      <div className="gdeck">
        <section className="sheet pad gsteps"><Moving g={g} steps={steps} save={save} /><WeekTask g={g} /></section>
        <section className="sheet pad">
          <T as="h3">About this goal</T>
          <Row l={L('Place')}><Choose v={g.sphere} set={(v) => save({ sphere: v, themes: null })} list={spheres().map((x) => [x.id, x.name])} title={L('Where it lives')} /></Row>
          <Row l={L('Tags')}><Pop face={<>{(g.themes ?? []).join(', ') || <span className="soft">{L('Choose')}</span>}<CaretDown size={13} weight="bold" /></>}>{() => <><h4>{s.name}</h4><Themes s={s} v={g.themes} set={(t) => save({ themes: t })} /></>}</Pop></Row>
          <Row l={L('Whose')}>{g.main ? nameOf(g.owner) : <Choose v={g.owner ?? 'both'} set={(v) => save({ owner: v })} list={whoList()} />}</Row>
          <Row l={L('Finish')}><MonthPick v={g.month} set={(m) => save({ month: m }, 'The flag walked to its new hill')} /></Row>
          <Row l={L('Moves by')}><Choose v={g.type} set={(v) => save({ type: v })} list={TYPES.map((t) => [t[0], L(t[1])])} /></Row>
          <Row l={L('Budget')}><Sum v={g.cost} set={(c) => save({ cost: c || null })} zero={L('No budget')} /></Row>
          <LetGo g={g} />
        </section>
        <div className="gside">
          <section className="sheet pad rew"><T as="h3">When the flag is up</T><Edit as="p" className="r" v={g.reward} ph={L('Write a free reward')} multi set={(t) => save({ reward: t || null })} /><T className="sm sb6" as="div">Free, as you agreed</T><img src={cut(flagOf(g))} alt="" /></section>
          <Notes on={g.id} />
        </div>
      </div>
      {party && <Party g={g} close={() => setParty(false)} />}
    </main>
  );
}
const TRAIL = [[16.6, 84], [34.6, 86], [49.7, 58], [69.5, 62], [81.7, 26]];
function Trail({ g, steps }: { g: Item; steps: Item[] }) {
  if (g.type !== 'steps' || !steps.length) return null;
  const first = steps.findIndex((s) => !s.done);
  const from = Math.max(0, Math.min((first < 0 ? steps.length : first) - 2, steps.length - 5));
  return <>{steps.slice(from, from + 5).map((s, i, a) => {
    const [x, y] = a.length === 1 ? TRAIL[2] : TRAIL[Math.round((i * 4) / (a.length - 1))], now = steps.indexOf(s) === first;
    return <div key={s.id} className={`tag talk trail ${now ? 'now' : ''} ${i % 2 ? 'odd' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}>{s.title || L('A step')}<small>{s.done ? L('Done') : now ? (s.date ? L('Now, due {d}', { d: short(s.date) }) : L('Now')) : s.date ? short(s.date) : ''}</small></div>;
  })}</>;
}
type Save = (p: Record<string, any>, t?: string) => void;
function Moving({ g, steps, save }: { g: Item; steps: Item[]; save: Save }) {
  const [adding, setAdding] = useState(false);
  const p = progress(g);
  const top = <><div className="f sb sm sb6 n" style={{ margin: '12px 0 7px' }}><span>{p.text}</span><span className="mu">{Math.round(p.p)}%</span></div><Bar p={p.p} c={barColor(g)} h={16} /></>;
  if (g.type === 'steps') {
    const move = (i: number, by: number) => { const a = [...steps]; const [x] = a.splice(i, 1); a.splice(i + by, 0, x); act('Moved', () => a.forEach((s, k) => s.order !== k + 1 && set(s.id, { order: k + 1 }))); };
    return (
      <>
        <div className="f sb"><T as="h2">Steps</T><AddLine onClick={() => setAdding(true)}>Add a step</AddLine></div>{steps.length > 0 && top}
        <div style={{ marginTop: 10 }}>
          {steps.map((s, i) => (
            <div key={s.id} className="line">
              <Tick on={!!s.done} label={s.title} set={() => act(s.done ? 'Not done yet' : 'One step closer', () => set(s.id, { done: s.done ? null : today() }))} />
              <Edit className={`sb6 grow ${s.done ? 'past' : ''}`} v={s.title} multi set={(t) => (t ? act('Step saved', () => set(s.id, { title: t })) : act('Step removed', () => drop(s.id)))} />
              <DatePick v={s.date} ph={L('Date')} clear set={(d) => act('Date saved', () => set(s.id, { date: d }))} />
              <Av w={s.who} x onClick={() => act('Changed', () => set(s.id, { who: nextWho(s.who) }))} />
              <More list={[[L('Up'), () => move(i, -1), i > 0], [L('Down'), () => move(i, 1), i < steps.length - 1], [L('Remove'), () => act('Step removed', () => drop(s.id)), true]]} />
            </div>
          ))}
          {adding ? <div className="line"><span className="chk" /><Edit key={steps.length} className="sb6 grow" start ph={L('What comes next?')} set={(t) => { if (t) { act('Step added', () => add('step', { goal: g.id, title: t, order: steps.length + 1 })); setTimeout(() => setAdding(true)); } }} onEnd={() => setAdding(false)} /></div>
            : steps.length === 0 && <button className="slot" onClick={() => setAdding(true)}><Plus size={16} weight="bold" /><W>Add the first small step</W></button>}
        </div>
      </>
    );
  }
  if (g.type === 'habit') {
    const now = weekNo(thisWeek()), marks = g.marks ?? {};
    return (
      <>
        <T as="h2">Every week</T>{top}
        <div className="weeks" style={{ marginTop: 16 }}>{Array.from({ length: WEEKS }, (_, i) => i + 1).map((w) => {
          const day = plus(weekOf(`${thisYear}-01-01`), (w - 1) * 7), on = !!marks[w];
          return <button key={w} disabled={w > now} className={`${on ? 'on' : ''} ${w === now ? 'cur' : ''}`} style={on ? { background: barColor(g) } : undefined} title={short(day)} aria-pressed={on} aria-label={L('Week {n}', { n: w })} onClick={() => { const m = { ...marks }; if (on) delete m[w]; else m[w] = 1; save({ marks: m }, on ? 'Taken back' : 'One more week'); }}>{on ? <Check size={13} weight="bold" color="#fff" /> : w}</button>;
        })}</div>
        <div style={{ marginTop: 14 }}><Row l={L('Weeks to reach the flag')}><Num v={g.weeks ?? WEEKS} set={(n) => save({ weeks: n && n > 0 ? Math.min(WEEKS, Math.round(n)) : null })} /></Row></div>
        <button className="btn" disabled={!!marks[now]} onClick={() => save({ marks: { ...marks, [now]: 1 } }, 'One more week')}><Check size={17} weight="bold" />{marks[now] ? L('This week is done') : L('We did it this week')}</button>
      </>
    );
  }
  if (g.type === 'number') {
    const jars = all('jar'), debts = all('debt'), tied = !!get(g.follows);
    return (
      <>
        <T as="h2">Where it is now</T>
        <div className="gl n bignum">{tied ? p.text : <><Num v={g.current ?? g.start ?? 0} set={(n) => save({ current: n ?? 0 })} /> <span className="of">{L('of')} <Num v={g.target} set={(n) => save({ target: n })} ph={L('how many?')} /> <Edit v={g.unit} ph={L('units')} set={(t) => save({ unit: t || null })} /></span></>}</div>{top}
        {!tied && <div className="chips" style={{ marginTop: 14 }}>{[1, 5].map((n) => <button key={n} className="chip" onClick={() => save({ current: (g.current ?? g.start ?? 0) + n * ((g.target ?? 0) < (g.start ?? 0) ? -1 : 1) }, 'Closer')}>{(g.target ?? 0) < (g.start ?? 0) ? '-' : '+'}{n}</button>)}</div>}
        <div style={{ marginTop: 14 }}>
          {!tied && <Row l={L('Started from')}><Num v={g.start ?? 0} set={(n) => save({ start: n ?? 0 })} /></Row>}
          <Row l={L('Counts by itself from')}><Choose v={g.follows ?? 'no'} set={(v) => save({ follows: v === 'no' ? null : v })} ph={L('Nothing')} list={[['no', L('Nothing, we type it')], ...jars.map((j) => [j.id, `${L('Jar')}: ${j.title}`] as [string, string]), ...debts.map((d) => [d.id, `${L('Debt')}: ${d.title}`] as [string, string])]} /></Row>
        </div>
      </>
    );
  }
  return <><T as="h2">Done or not done</T>{top}<button className={`btn ${g.done ? 'o' : ''}`} style={{ marginTop: 18 }} onClick={() => save({ done: g.done ? null : today() }, g.done ? 'Not done yet' : 'Done!')}><Check size={17} weight="bold" />{g.done ? L('It is not done yet') : L('It is done')}</button></>;
}
export function More({ list }: { list: [string, () => void, boolean?][] }) {
  return <Pop className="ico" label={L('More')} w={210} face={<DotsThree size={22} weight="bold" color="#4b6968" />}>{(close) => <div className="opts">{list.filter((x) => x[2] !== false).map(([t, f]) => <button key={t} onClick={() => { close(); f(); }}>{t}</button>)}</div>}</Pop>;
}
function WeekTask({ g }: { g: Item }) {
  const [on, setOn] = useState(false);
  const t = all('task').filter((x) => x.goal === g.id && !x.done);
  return (
    <div className="weektask">
      <T as="h4">Next small task</T>
      {t.map((x) => <p key={x.id}><Edit v={x.title} set={(v) => v ? act('Task saved', () => set(x.id, { title: v })) : act('Task removed', () => drop(x.id))} /> <span className="mu sm">{x.week === thisWeek() ? L('this week, {name}', { name: nameOf(x.who) }) : L('waiting')}</span></p>)}
      {on ? <p><Edit start ph={L('One thing for this week')} onEnd={() => setOn(false)} set={(v) => { if (!v) return; const w = (g.owner === 'b' ? 'b' : 'a') as Who; act('Task added', () => add('task', { title: v, goal: g.id, who: w, main: true, ...(inWeek().filter((x) => x.who === w).length < MAX_WEEK ? { week: thisWeek() } : {}) })); }} /></p>
        : <button className="link" onClick={() => setOn(true)}><Plus size={16} weight="bold" /><W>Add a task</W></button>}
    </div>
  );
}
function LetGo({ g }: { g: Item }) {
  const [sure, setSure] = useState(false);
  return (
    <div className="f c gap10" style={{ marginTop: 16 }}>
      <AddPhoto className="btn o" set={(p) => act('Photo saved', () => set(g.id, { photo: p }))}><Pic size={18} weight="bold" />{g.photo ? L('Another photo') : L('Add a photo')}</AddPhoto>
      {g.photo && <button className="link mid" onClick={() => act('The drawing is back', () => set(g.id, { photo: null }))}><W>Back to the drawing</W></button>}
      {!sure ? <button className="link mid mu" onClick={() => setSure(true)}><W>Move or let it go</W></button> : <div className="weektask">
        <T as="p">Changing your mind is fine. Nothing is lost.</T>
        <div className="chips" style={{ marginTop: 10 }}><button className="chip" onClick={() => { act('Kept for later', () => set(g.id, { status: 'someday', main: null })); go('/goals'); }}><W>Later</W></button><button className="chip" onClick={() => { act('Let go', () => set(g.id, { status: 'let go', main: null })); go('/goals'); }}><W>Let it go</W></button><button className="chip" onClick={() => { act('Goal removed', () => { stepsOf(g.id).forEach((s) => drop(s.id)); drop(g.id); }); go('/goals'); }}><Trash size={15} weight="bold" /><W>Remove</W></button></div></div>}
    </div>
  );
}
export function Notes({ on }: { on: string }) {
  const [adding, setAdding] = useState(false);
  const list = all('note').filter((n) => n.on === on);
  return (
    <section className="sheet pad"><T as="h3">Notes</T>
      <div style={{ margin: '10px 0' }}>{list.map((n) => <p key={n.id} className="note"><Edit v={n.text} multi set={(t) => (t ? act('Note saved', () => set(n.id, { text: t })) : act('Note removed', () => drop(n.id)))} /></p>)}</div>
      {adding ? <Edit as="div" className="inp area" start multi ph={L('Write a note')} onEnd={() => setAdding(false)} set={(t) => { if (t) act('Note saved', () => add('note', { on, text: t })); }} /> : <button className="inp soft" onClick={() => setAdding(true)}><W>Write a note</W></button>}
    </section>
  );
}

/* ================= the flag goes up ================= */
function Party({ g, close }: { g: Item; close: () => void }) {
  const mine = all('reward').filter((r) => !r.goal && (g.owner === 'both' || !g.owner || r.who === g.owner || !r.who)).slice(0, g.reward ? 2 : 3);
  const [pick, setPick] = useState<string>(g.tookReward ?? (g.reward ? 'own' : mine[0]?.id ?? ''));
  const was = g.status === 'planted';
  const take = () => {
    if (!was) act('The flag is planted', () => { set(g.id, { status: 'planted', plantedOn: today(), tookReward: pick || null }); const r = get(pick); if (r) set(r.id, { used: (r.used ?? 0) + 1 }); });
    close(); go('/');
  };
  return (
    <Modal close={close} label={g.title} className="party">
      <div className="scene"><Cover g={g} /><img className="up" src={cut(flagOf(g))} alt="" /><img className="folk" src={cut(g.owner === 'a' ? 'one' : g.owner === 'b' ? 'two' : 'pair')} alt="" />{Array.from({ length: 26 }, (_, i) => <i key={i} className="bit" style={{ left: `${(i * 37) % 100}%`, background: ['#d9432a', '#ffc83d', '#1b7fa6', '#f7a8bf', '#2c9a5d'][i % 5], animationDelay: `${(i % 9) * 0.09}s`, rotate: `${i * 41}deg` }} />)}</div>
      <div className="in">
        <Edit as="h1" v={g.after ?? g.title} set={(t) => t && act('Saved', () => set(g.id, { after: t }))} />
        <p className="mu">{was ? L('Planted on {d}.', { d: short(g.plantedOn ?? today()) }) : L('The flag stays on the hill of {m}.', { m: MONTHS[g.month ?? 11] })}</p>
        {(g.reward || mine.length > 0) && !was && <div className="rews">{g.reward && <button className={pick === 'own' ? 'on' : ''} aria-pressed={pick === 'own'} onClick={() => setPick('own')}><b>{g.reward}</b><span className="sm">{L('Chosen when you planned it')}</span></button>}{mine.map((r) => <button key={r.id} className={pick === r.id ? 'on' : ''} aria-pressed={pick === r.id} onClick={() => setPick(r.id)}><b>{r.text}</b><span className="sm">{L('From your list')}</span></button>)}</div>}
        {!g.reward && mine.length === 0 && !was && <p style={{ marginTop: 16 }}><Gift size={18} weight="fill" color="#d9432a" style={{ verticalAlign: '-3px' }} /> {L('Choose something free and nice for today.')}</p>}
        <div className="f sb wrap gap10" style={{ marginTop: 22 }}><AddPhoto set={(p) => act('Photo saved', () => set(g.id, { photo: p }))}><Pic size={19} weight="bold" /><W>Add a photo of the day</W></AddPhoto><button className="btn co" data-first onClick={take}>{was ? <W>Back to the valley</W> : pick ? <W>Take this reward</W> : <W>Plant the flag</W>}</button></div>
      </div>
      <span className="x"><Close onClick={close} /></span>
    </Modal>
  );
}
export { possessive, planted, CalendarBlank };
