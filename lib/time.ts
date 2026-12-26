import { DAY, YEAR } from './env.ts';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MON = MONTHS.map((m) => m.slice(0, 3));
const two = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const at = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1, 12); };
export const plus = (s: string, days: number) => { const d = at(s); d.setDate(d.getDate() + days); return iso(d); };
export const between = (a: string, b: string) => Math.round((at(b).getTime() - at(a).getTime()) / 864e5);
export const ym = (s: string) => s.slice(0, 7);
export const ymOf = (m: number, y = YEAR) => `${y}-${two(m + 1)}`;
export const monthIx = (s: string) => Number(s.slice(5, 7)) - 1;
export const lastDay = (m: string) => { const [y, k] = m.split('-').map(Number); return new Date(y, k, 0).getDate(); };
export const nextYm = (m: string, n = 1) => { const [y, k] = m.split('-').map(Number); const d = new Date(y, k - 1 + n, 1, 12); return `${d.getFullYear()}-${two(d.getMonth() + 1)}`; };
export const inMonth = (m: string, day: number) => `${m}-${two(Math.min(Math.max(1, day), lastDay(m)))}`;

/** The hub lives inside its year: before it starts, today is its first day. */
export const within = (s: string) => (s < `${YEAR}-01-01` ? `${YEAR}-01-01` : s > `${YEAR}-12-31` ? `${YEAR}-12-31` : s);
export const today = () => DAY || within(iso(new Date()));

/** A week is named by its Monday. */
export const weekOf = (s: string) => { const d = at(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
export const weekNo = (monday: string) => Math.round(between(weekOf(`${YEAR}-01-01`), monday) / 7) + 1;
export const WEEKS = weekNo(weekOf(`${YEAR}-12-31`));
export const say = (s: string, year = false) => { const d = at(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}${year || d.getFullYear() !== YEAR ? ` ${d.getFullYear()}` : ''}`; };
export const short = (s: string) => { const d = at(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };
export const weekName = (monday: string) => {
  const a = within(monday), b = within(plus(monday, 6));
  return ym(a) === ym(b) ? `${at(a).getDate()} to ${say(b)}` : `${say(a)} to ${say(b)}`;
};
