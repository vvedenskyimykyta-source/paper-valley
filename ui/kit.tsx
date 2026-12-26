'use client';
import { ArrowLeft, CaretDown, Camera, Check, Plus, X } from '@phosphor-icons/react';
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cents, eur } from '@/lib/money';
import { get, keepPhoto, photoUrl, say as toast } from '@/lib/store';
import { BASE, CUR, SIGN, YEAR } from '@/lib/env';
import { MON, MONTHS, at, iso, monthIx, say, short } from '@/lib/time';
import { Edit, W } from './words';

export type Who = 'a' | 'b';
export const Me = createContext<Who>('a');
export const useMe = () => useContext(Me);
export const person = (w: Who) => ({ name: (get(`person:${w}`)?.name as string) || (w === 'a' ? 'One' : 'Two'), color: (get(`person:${w}`)?.color as string) || (w === 'a' ? '#1b7fa6' : '#ffd23f') });
export const nameOf = (w?: string) => (w === 'a' || w === 'b' ? person(w).name : 'Ours');
/** The year is named only when it is another one. */
export const monthName = (m: string) => `${MONTHS[monthIx(m)]}${m.startsWith(String(YEAR)) ? '' : ` ${m.slice(0, 4)}`}`;
export const cut = (n: string) => `${BASE}/cut/${n}.webp`;
export const art = (n: string) => `${BASE}/art/${n}.webp`;
export const inkOn = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150 ? '#123b3a' : '#fff'; };

/* ---------- where we are ---------- */
export const go = (to: string, replace = false) => {
  history[replace ? 'replaceState' : 'pushState'](null, '', BASE + to);
  const to1 = to.split('#')[1];
  if (!replace && !to1) window.scrollTo(0, 0);
  // the part of the page may still have to be drawn
  if (to1) { let n = 0; const find = () => { const el = document.getElementById(to1); if (el) el.scrollIntoView({ block: 'start' }); else if (n++ < 30) requestAnimationFrame(find); }; requestAnimationFrame(find); }
};
export function A({ to, children, className, style, label }: { to: string; children: ReactNode; className?: string; style?: CSSProperties; label?: string }) {
  return <a href={BASE + to} aria-label={label} className={className} style={style} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(to); }}>{children}</a>;
}

/* ---------- small parts ---------- */
export function Av({ w, x, onClick }: { w?: string; x?: boolean; onClick?: () => void }) {
  const style = (p: Who) => ({ background: person(p).color, color: inkOn(person(p).color) });
  const one = (p: Who) => <span key={p} className={`av ${x ? 'x' : ''}`} style={style(p)} aria-label={person(p).name}>{person(p).name[0]?.toUpperCase()}</span>;
  const body = w === 'a' || w === 'b' ? one(w) : <span className="pairav">{one('a')}{one('b')}</span>;
  return onClick ? <button className="bare" onClick={(e) => { e.stopPropagation(); onClick(); }} title="Change whose it is">{body}</button> : body;
}
/** Whose it is: tap goes round. */
export const nextWho = (w?: string) => (w === 'a' ? 'b' : w === 'b' ? null : 'a');

export function Bar({ p, c, h = 14 }: { p: number | number[]; c: string | string[]; h?: number }) {
  const ps = [p].flat(), cs = [c].flat();
  return <div className="bar" style={{ height: h }}>{ps.map((v, i) => <b key={i} style={{ width: `${Math.max(0, Math.min(100, v))}%`, background: cs[i] }} />)}</div>;
}
export function Tick({ on, set, big, label }: { on: boolean; set: () => void; big?: boolean; label: string }) {
  return <button className={`chk ${on ? 'y' : ''} ${big ? 'big' : ''}`} role="checkbox" aria-checked={on} aria-label={label} onClick={(e) => { e.stopPropagation(); set(); }}>{on && <Check size={big ? 16 : 13} weight="bold" color="#fff" />}</button>;
}
export function Chips<V extends string>({ list, v, set, paper }: { list: [V, ReactNode][]; v: V | undefined; set: (v: V) => void; paper?: boolean }) {
  return <div className="chips">{list.map(([k, t]) => <button key={k} className={`chip ${v === k ? 'on' : paper ? 'paper' : ''}`} aria-pressed={v === k} onClick={() => set(k)}>{t}</button>)}</div>;
}
export function AddLine({ children, onClick }: { children: string; onClick: () => void }) {
  return <button className="link" onClick={onClick}><Plus size={17} weight="bold" /><W>{children}</W></button>;
}
export const Row = ({ l, children }: { l: ReactNode; children: ReactNode }) => <div className="row"><span className="mu">{l}</span><span className="val">{children}</span></div>;

/* ---------- something that opens from what was tapped ---------- */
export function Pop({ face, children, className = 'pick', label, w = 300 }: { face: ReactNode; children: (close: () => void) => ReactNode; className?: string; label?: string; w?: number }) {
  const [on, setOn] = useState(false);
  const btn = useRef<HTMLButtonElement>(null), box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<CSSProperties>({ visibility: 'hidden' });
  useLayoutEffect(() => {
    if (!on || !btn.current || !box.current) return;
    const place = () => {
      if (!btn.current || !box.current) return;
      if (innerWidth < 600) return setPos({ left: 8, right: 8, bottom: 8, width: 'auto' });
      const r = btn.current.getBoundingClientRect(), h = box.current.offsetHeight;
      const top = r.bottom + 8 + h <= innerHeight - 8 ? r.bottom + 8 : r.top - h - 8 >= 8 ? r.top - h - 8 : Math.max(8, innerHeight - h - 8);
      setPos({ left: Math.max(8, Math.min(r.left, innerWidth - w - 12)), top, width: w });
    };
    place();
    const ro = new ResizeObserver(place); // what is inside may grow after it opened
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [on, w]);
  useEffect(() => {
    if (!on) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOn(false); btn.current?.focus(); } };
    document.addEventListener('keydown', key, true);
    return () => document.removeEventListener('keydown', key, true);
  }, [on]);
  return (
    <>
      <button ref={btn} className={`${className} ${on ? 'on' : ''}`} aria-expanded={on} aria-label={label} onClick={(e) => { e.stopPropagation(); setOn(!on); }}>{face}</button>
      {on && createPortal(
        <div className="popback" onMouseDown={() => setOn(false)} onClick={(e) => e.stopPropagation()}>
          <div ref={box} className="pop sheet" style={pos} role="dialog" onMouseDown={(e) => e.stopPropagation()}>{children(() => setOn(false))}</div>
        </div>, document.body)}
    </>
  );
}
export function Choose<V extends string>({ v, set, list, ph = 'Choose', title, label }: { v?: V | null; set: (v: V) => void; list: [V, ReactNode][]; ph?: string; title?: string; label?: string }) {
  const now = list.find(([k]) => k === v)?.[1];
  return (
    <Pop label={label} face={<>{now ?? <span className="soft">{ph}</span>}<CaretDown size={13} weight="bold" /></>} w={260}>
      {(close) => <>{title && <h4 style={{ marginBottom: 8 }}>{title}</h4>}<div className="opts">{list.map(([k, t]) => <button key={k} className={k === v ? 'on' : ''} onClick={() => { set(k); close(); }}>{t}</button>)}</div></>}
    </Pop>
  );
}
export function MonthPick({ v, set, title = 'Move the flag to' }: { v?: number | null; set: (m: number) => void; title?: string }) {
  return (
    <Pop face={<>{v === undefined || v === null ? <span className="soft">Choose</span> : MONFULL[v]}<CaretDown size={13} weight="bold" /></>}>
      {(close) => <><h4>{title}</h4><Months v={v} set={(m) => { set(m); close(); }} /></>}
    </Pop>
  );
}
const MONFULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const Months = ({ v, set }: { v?: number | null; set: (m: number) => void }) => (
  <div className="months">{MON.map((m, i) => <button key={m} className={i === v ? 'on' : ''} aria-pressed={i === v} onClick={() => set(i)}>{m}</button>)}</div>
);
/** A date: the browser's own calendar opens under the text. */
export function DatePick({ v, set, year, ph = 'Choose a date', clear }: { v?: string | null; set: (d: string | null) => void; year?: boolean; ph?: string; clear?: boolean }) {
  return (
    <span className="datepick">
      <span className={v ? '' : 'soft'}>{v ? (year ? say(v, true) : short(v)) : ph}</span>
      <input type="date" aria-label={ph} value={v ?? ''} onClick={(e) => { e.stopPropagation(); try { (e.target as HTMLInputElement).showPicker(); } catch { /* typed instead */ } }}
        onChange={(e) => { const d = e.target.value; if (d ? /^(19|20|21)\d\d-/.test(d) : clear) set(d || null); }} />
    </span>
  );
}
/** A sum in cents. */
export function Sum({ v, set, className, sign, cur, zero = `${SIGN}0` }: { v?: number | null; set: (c: number) => void; className?: string; sign?: boolean; cur?: string; zero?: string }) {
  const plain = v ? String(Math.round(v) / 100) : '';
  const show = v ? (cur && cur !== CUR ? `${Math.round(v / 100).toLocaleString('en-US')} ${cur}` : (sign && v > 0 ? '+' : '') + eur(v, true)) : <span className="soft">{zero}</span>;
  return <Edit className={`n ${className ?? ''}`} mode="decimal" v={plain} show={show} label="Sum" set={(t) => { const c = cents(t); if (c === null && t) toast('That is not a number'); else set(c ?? 0); }} />;
}
export function Num({ v, set, unit = '', ph = '0', className }: { v?: number | null; set: (n: number | null) => void; unit?: string; ph?: string; className?: string }) {
  return <Edit className={`n ${className ?? ''}`} mode="decimal" v={v || v === 0 ? String(v) : ''} show={v || v === 0 ? `${v.toLocaleString('en-US')}${unit ? ` ${unit}` : ''}` : <span className="soft">{ph}</span>} label="Number"
    set={(t) => { if (!t) return set(null); const n = Number(t.replace(',', '.').replace(/[^\d.-]/g, '')); if (Number.isFinite(n)) set(n); else toast('That is not a number'); }} />;
}

/* ---------- a sheet over the page ---------- */
export function Modal({ close, children, className = '', label }: { close: () => void; children: ReactNode; className?: string; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    const first = box.current?.querySelector<HTMLElement>('[data-first]') ?? box.current;
    first?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('.popback')) close();
      if (e.key === 'Tab' && box.current && !document.querySelector('.popback')) {
        const f = [...box.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input,textarea,select,[tabindex="0"]')].filter((x) => x.offsetParent);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener('keydown', key);
    return () => { document.body.style.overflow = ''; document.removeEventListener('keydown', key); was?.focus?.({ preventScroll: true }); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createPortal(
    <div className="veil" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={box} className={`modal sheet ${className}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>{children}</div>
    </div>, document.body);
}
export const Close = ({ onClick }: { onClick: () => void }) => <button className="ico" aria-label="Close" onClick={onClick}><X size={24} weight="bold" /></button>;
export const Back = ({ to }: { to: string }) => <A to={to} className="btn w backbtn" label="Back"><ArrowLeft size={20} weight="bold" /></A>;

/* ---------- photos ---------- */
export function Photo({ path, className, style }: { path: string; className?: string; style?: CSSProperties }) {
  const [url, setUrl] = useState('');
  useEffect(() => { let on = true; photoUrl(path).then((u) => on && setUrl(u)).catch(() => {}); return () => { on = false; }; }, [path]);
  return url ? <img src={url} alt="" className={className} style={style} /> : <span className={className} style={{ display: 'block', background: '#e6f0ed', ...style }} />;
}
export function AddPhoto({ set, children, className = 'link' }: { set: (path: string) => void; children: ReactNode; className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <label className={className} style={{ cursor: 'pointer' }}>
      {busy ? <><Camera size={19} weight="bold" />Saving the photo</> : children}
      <input type="file" accept="image/*" className="hid" disabled={busy} onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = '';
        if (!f) return;
        setBusy(true);
        try { set(await keepPhoto(f)); } catch { toast('This photo did not save, try another one'); }
        setBusy(false);
      }} />
    </label>
  );
}

/* ---------- curves ---------- */
export function path(pts: number[], W: number, H: number, min: number, max: number) {
  const X = (i: number) => (pts.length < 2 ? 0 : (i * W) / (pts.length - 1)), Y = (v: number) => H - ((v - min) / (max - min || 1)) * H;
  let d = `M0 ${Y(pts[0] ?? 0).toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) { const m = (X(i - 1) + X(i)) / 2; d += ` C${m.toFixed(1)} ${Y(pts[i - 1]).toFixed(1)} ${m.toFixed(1)} ${Y(pts[i]).toFixed(1)} ${X(i).toFixed(1)} ${Y(pts[i]).toFixed(1)}`; }
  const z = Y(Math.max(min, Math.min(max, 0)));
  return { line: d, fill: `${d} L${X(pts.length - 1)} ${z} L0 ${z} Z`, X, Y };
}
/** The real width of a box, so that a chart is drawn for it and its text is never stretched. */
export function useWidth<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  const [w, setW] = useState(0);
  useEffect(() => { if (!ref.current) return; const o = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width))); o.observe(ref.current); return () => o.disconnect(); }, []);
  return [ref, w] as const;
}
export { at, iso };
