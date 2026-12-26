import { CUR, SIGN } from './env';
import { all, get, type Item } from './store';
import { owedEur, firstOwed, saved } from './money';
import { today, weekOf, WEEKS, monthIx, plus, daysLeft } from './year';

export const SPHERES = [
  { id: 'money', name: 'Money', color: '#1b7fa6', note: 'Debts, savings, investing, taxes', themes: ['Debts', 'Savings', 'Investing', 'Taxes'] },
  { id: 'work', name: 'Work', color: '#e4573d', note: 'Career, own projects, blog', themes: ['Career', 'Own projects', 'Blog'] },
  { id: 'health', name: 'Health', color: '#2c8a57', note: 'Sport, doctors, sleep, self-care', themes: ['Sport', 'Doctors', 'Sleep', 'Self-care'] },
  { id: 'us', name: 'Us', color: '#ff5c8a', note: 'Time together, parents, friends', themes: ['Time together', 'Parents', 'Friends'] },
  { id: 'papers', name: 'Papers', color: '#4fb0cf', note: 'Residence, licences, insurance', themes: ['Residence', 'Licences', 'Insurance'] },
  { id: 'home', name: 'Home', color: '#e0a800', note: 'Housing, repairs, pets', themes: ['Housing', 'Repairs', 'Pets'] },
  { id: 'travel', name: 'Travel', color: '#f26a3d', note: 'Trips, visas, places to see', themes: ['Trips', 'Visas', 'Places to see'] },
  { id: 'growth', name: 'Growth', color: '#17665a', note: 'Languages, books, courses', themes: ['Languages', 'Books', 'Courses'] },
];
export type Sphere = (typeof SPHERES)[number];
export const spheres = (): Sphere[] => SPHERES.map((s) => { const m = get(`sphere:${s.id}`); return { ...s, name: m?.name || s.name, note: m?.note || s.note, themes: m?.themes ?? s.themes }; });
export const sphere = (id?: string) => spheres().find((s) => s.id === id) ?? spheres()[6];

export const MAX_WEEK = 3;
/** Whose first goal a card is: the shared one, or one person's own. */
export const mainGoal = (o: 'both' | 'a' | 'b') => goals().find((g) => g.main && (g.owner ?? 'both') === o);
export const goals = () => all('goal').filter((g) => !g.status || g.status === 'active' || g.status === 'planted');
export const active = () => all('goal').filter((g) => !g.status || g.status === 'active');
export const planted = () => all('goal').filter((g) => g.status === 'planted');
export const stepsOf = (id: string) => all('step').filter((s) => s.goal === id);
export const flagOf = (g: Item) => (g.owner === 'a' ? 'flagB' : g.owner === 'b' ? 'flagY' : 'flagR');

/** How far a goal has come, 0 to 100, and the same in words. */
export function progress(g: Item): { p: number; text: string; full: boolean } {
  if (g.status === 'planted') return { p: 100, text: 'Flag planted', full: true };
  if (g.type === 'steps') {
    const s = stepsOf(g.id), d = s.filter((x) => x.done).length;
    return { p: s.length ? (d / s.length) * 100 : 0, text: s.length ? `${d} of ${s.length} steps` : 'No steps yet', full: s.length > 0 && d === s.length };
  }
  if (g.type === 'habit') {
    const d = Object.keys(g.marks ?? {}).length, n = g.weeks || WEEKS;
    return { p: (d / n) * 100, text: `${d} of ${n} weeks`, full: d >= n };
  }
  if (g.type === 'number') {
    const f = follow(g);
    if (f) return f;
    const a = g.start ?? 0, b = g.target ?? 0, c = g.current ?? a;
    const p = b === a ? 0 : ((c - a) / (b - a)) * 100;
    const u = g.unit ? ` ${g.unit}` : '';
    return { p: Math.max(0, Math.min(100, p)), text: g.target ? `${c.toLocaleString('en-US')} of ${b.toLocaleString('en-US')}${u}` : 'Set the number', full: !!g.target && p >= 100 };
  }
  return { p: g.done ? 100 : 0, text: g.done ? 'Done' : 'Not done yet', full: !!g.done };
}
/** A goal can follow a jar or a debt, then nothing has to be typed twice. */
function follow(g: Item) {
  const it = get(g.follows);
  if (!it) return null;
  const e = all('entry'), f = (c: number) => `${SIGN}${Math.round(c / 100).toLocaleString('en-US')}`;
  if (it.kind === 'jar') { const s = saved(it, e); return { p: it.target ? Math.min(100, (s / it.target) * 100) : 0, text: `${f(s)} of ${f(it.target ?? 0)}`, full: !!it.target && s >= it.target }; }
  if (it.kind === 'debt') { const rate = it.cur && it.cur !== CUR ? Number(it.fx) || 1 : 1, was = firstOwed(it) / rate, now = owedEur(it, e, today()); return { p: was ? Math.max(0, (1 - now / was) * 100) : 0, text: `${f(now)} left of ${f(was)}`, full: was > 0 && now <= 0 }; }
  return null;
}
export const barColor = (g: Item) => sphere(g.sphere).color;

/* ---------- tasks ---------- */
export const thisWeek = () => weekOf(today());
/** A task left behind in an old week has moved once more, even if nobody touched it. */
export const moves = (t: Item) => (t.moves ?? 0) + (t.week && t.week < thisWeek() && !t.done ? 1 : 0);
export const inWeek = (w = thisWeek()) => all('task').filter((t) => t.week === w);
export const waiting = () => all('task').filter((t) => !t.done && (!t.week || t.week < thisWeek()));
export const papersDue = () => all('paper').filter((p) => p.runsOut && daysLeft(p.runsOut) <= (p.remind ?? 3) * 30 && !all('task').some((t) => t.paper === p.id && !t.done)).sort((a, b) => a.runsOut.localeCompare(b.runsOut));

export const checkins = () => all('checkin').filter((c) => c.done).sort((a, b) => a.id.localeCompare(b.id));

/** A wish is ready when what it waits for has come true. */
export function wishState(w: Item): { ready: boolean; text: string } {
  const c = w.cond ?? { t: 'days', n: 30 };
  if (c.t === 'goal') { const g = get(c.id); return !g ? { ready: true, text: 'Nothing to wait for' } : { ready: g.status === 'planted', text: g.status === 'planted' ? `Ready: ${g.title}` : `After “${g.title}”` }; }
  if (c.t === 'jar') { const j = get(c.id); if (!j) return { ready: true, text: 'Nothing to wait for' }; const s = saved(j, all('entry')), full = !!j.target && s >= j.target; return { ready: full, text: full ? `Ready: the jar “${j.title}” is full` : `When the jar “${j.title}” is full` }; }
  if (c.t === 'debt') { const d = get(c.id); const left = d ? owedEur(d, all('entry'), today()) : 0; return { ready: left <= 0, text: left <= 0 ? 'Ready: the debt is closed' : `After “${d!.title}” is closed` }; }
  const left = daysLeft(plus(w.since ?? today(), c.n ?? 30));
  return { ready: left <= 0, text: left <= 0 ? `Ready: ${c.n ?? 30} days have passed` : `Wait ${c.n ?? 30} days, ${left} left` };
}
export { monthIx };
