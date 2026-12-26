import type { Item } from './store';
import { cents } from './money.ts';
import { between, inMonth, ym } from './time.ts';

export type Found = { date: string; text: string; amount: number; dir: 'in' | 'out'; hash: string; cat?: string; dup?: boolean; plan?: string; known?: boolean };

export function table(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, '');
  const head = t.slice(0, 4000);
  const sep = [';', '\t', ',', '|'].map((s) => [s, head.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell.trim()); cell = ''; }
    else if (c === '\n') { row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

const HEAD = {
  date: /(completed date|booking|buchung|fecha|дата|data|date)/i,
  text: /(descri|concepto|verwendungszweck|libell|opis|деталі|опис|призначення|описание|детали|payee|merchant|details|name)/i,
  amount: /(amount|importe|montant|kwota|сума|сумма|valor|betrag)/i,
  debit: /(debit|cargo|paid out|витрат|débito)/i,
  credit: /(credit|abono|paid in|надходж|crédito)/i,
  state: /(state|status|estado)/i,
  fee: /^(fee|comisi[oó]n)$/i,
  cur: /(currency|divisa|devise|währung|waluta|moneda|валюта$)/i,
};
export type Cols = { date: number; text: number; amount: number; debit: number; credit: number; state: number; fee: number; cur: number; from: number };

export function columns(rows: string[][]): Cols | null {
  for (let r = 0; r < Math.min(rows.length, 25); r++) {
    const h = rows[r];
    const ix = (re: RegExp, not: number[] = []) => h.findIndex((c, i) => re.test(c) && !not.includes(i));
    const done = h.findIndex((c) => /completed date|fecha valor|value date/i.test(c));
    const date = done >= 0 ? done : ix(HEAD.date);
    const text = ix(HEAD.text, [date]);
    // when a card has its own currency, its column is the one the balance moves by
    const own = h.findIndex((c) => /(валюті картки|валюте карты)/i.test(c));
    const amount = own >= 0 ? own : ix(HEAD.amount, [date, text]);
    const debit = ix(HEAD.debit, [date, text]), credit = ix(HEAD.credit, [date, text]);
    if (date >= 0 && text >= 0 && (amount >= 0 || debit >= 0 || credit >= 0)) return { date, text, amount, debit, credit, state: ix(HEAD.state), fee: ix(HEAD.fee), cur: ix(HEAD.cur, [amount]), from: r + 1 };
  }
  return null;
}

/** Day first, except when the numbers cannot be read that way. */
export function day(s: string, monthFirst = false): string | null {
  let m = s.match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  let y, k, d;
  if (m) [, y, k, d] = m.map(Number);
  else {
    m = s.match(/(\d{1,2})[-./ ](\d{1,2})[-./ ](\d{2,4})/);
    if (!m) return null;
    let [, a, b, c] = m.map(Number);
    if (monthFirst) [a, b] = [b, a];
    d = a; k = b; y = c < 100 ? 2000 + c : c;
  }
  if (k > 12 || k < 1 || d < 1 || d > 31) return null;
  return `${y}-${String(k).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

const norm = (s: string) => s.toLowerCase().replace(/[\d*#]+/g, ' ').replace(/[^\p{L} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
/** The part of a bank line that stays the same next month. */
export const stem = (s: string) => norm(s).split(' ').filter((w) => w.length > 2).slice(0, 2).join(' ') || norm(s);

export function read(text: string, opt: { fx?: number; who: string; entries: Item[]; rules: Item[]; plans: { key: string; amount: number; date: string; dir: string; cat?: string }[] }): { found: Found[]; cur?: string } | null {
  const rows = table(text), c = columns(rows);
  if (!c) return null;
  const body = rows.slice(c.from);
  const monthFirst = body.some((r) => /^\d{1,2}[/.-](1[3-9]|2\d|3[01])[/.-]/.test(r[c.date] ?? ''));
  const count = new Map<string, number>(), known = new Set(opt.entries.map((e) => e.hash).filter(Boolean));
  const taken = new Set<string>();
  const found: Found[] = [];
  const curs = new Map<string, number>();
  for (const r of body) {
    if (c.state >= 0 && /(revert|declin|fail|pending|rechaz|cancel)/i.test(r[c.state] ?? '')) continue;
    const date = day(r[c.date] ?? '', monthFirst);
    if (!date) continue;
    let v = c.amount >= 0 ? cents(r[c.amount] ?? '') : null;
    if (v === null) { const o = cents(r[c.debit] ?? ''), i = cents(r[c.credit] ?? ''); v = i ? Math.abs(i) : o ? -Math.abs(o) : null; }
    if (v === null) continue;
    if (c.fee >= 0) v -= Math.abs(cents(r[c.fee] ?? '') ?? 0);
    if (!v) continue;
    if (c.cur >= 0 && r[c.cur]) curs.set(r[c.cur], (curs.get(r[c.cur]) ?? 0) + 1);
    const amount = Math.round(Math.abs(v) / (opt.fx || 1)), dir = v < 0 ? 'out' : 'in';
    const label = (r[c.text] ?? '').slice(0, 140);
    const base = `${opt.who}|${date}|${v}|${norm(label)}`, n = count.get(base) ?? 0;
    count.set(base, n + 1);
    const f: Found = { date, text: label, amount, dir, hash: `${base}|${n}` };
    const twin = opt.entries.find((e) => !e.hash && e.done && e.dir === dir && e.amount === amount && e.who === opt.who && Math.abs(between(e.date, date)) <= 2 && !taken.has(e.id));
    if (known.has(f.hash)) f.dup = true;
    else if (twin) { f.dup = true; taken.add(twin.id); }
    else {
      const p = opt.plans.find((q) => !taken.has(q.key) && q.dir === dir && Math.abs(q.amount - amount) <= Math.max(200, q.amount * 0.03) && Math.abs(between(q.date, date)) <= 6);
      if (p) { f.plan = p.key; f.cat = p.cat; f.known = true; taken.add(p.key); }
      else {
        const s = norm(label);
        const rule = [...opt.rules].reverse().find((x) => x.match && s.includes(x.match) && (!x.dir || x.dir === dir));
        if (rule) { f.cat = rule.cat; f.known = true; }
      }
    }
    found.push(f);
  }
  const cur = [...curs].sort((a, b) => b[1] - a[1])[0]?.[0];
  return { found: found.sort((a, b) => b.date.localeCompare(a.date)), cur };
}
export { inMonth, ym };
