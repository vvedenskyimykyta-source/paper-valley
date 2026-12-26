'use client';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { act, all, drop, get, set, useHub } from '@/lib/store';

/* Every word of the interface can be renamed. The original text is the key. */
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + s.length.toString(36); };
const idOf = (s: string) => `label:${hash(s)}`;
type Vars = Record<string, string | number>;
const fill = (s: string, v?: Vars) => (v ? s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)) : s);
export const L = (s: string, v?: Vars) => fill(get(idOf(s))?.text ?? s, v);
export const renamed = () => all('label').length;
export const originals = () => act('The original words are back', () => all('label').forEach((l) => drop(l.id)));

let mode = false;
const modeEars = new Set<(v: boolean) => void>();
export const setRename = (v: boolean) => { mode = v; modeEars.forEach((f) => f(v)); };
export function useRename() {
  const [v, s] = useState(mode);
  useEffect(() => { s(mode); modeEars.add(s); return () => { modeEars.delete(s); }; }, []);
  return v;
}

/** A word on a button, a tab or a chip. It becomes editable while the hub is being renamed. */
export function W({ children, v }: { children: string; v?: Vars }) {
  useHub();
  const on = useRename();
  if (!on) return <>{L(children, v)}</>;
  return <Edit className="rn" v={L(children)} show={L(children, v)} set={(t) => rename(children, t)} />;
}
function rename(original: string, t: string) {
  act('Renamed for both of you', () => { if (!t || t === original) drop(idOf(original)); else set(idOf(original), { text: t, was: original }, 'label'); });
}

/** A heading or a description of the interface. Click it at any time. */
export function T({ children, v, as, className, style }: { children: string; v?: Vars; as?: any; className?: string; style?: CSSProperties }) {
  useHub();
  return <Edit as={as} className={className} style={style} v={L(children)} show={L(children, v)} set={(t) => rename(children, t)} multi={children.length > 40} />;
}

type EditProps = {
  v?: string; set: (t: string) => void; show?: ReactNode; ph?: string; as?: any; className?: string; style?: CSSProperties;
  multi?: boolean; big?: boolean; mode?: 'text' | 'decimal' | 'url'; label?: string; start?: boolean; onEnd?: () => void;
};
/** Text that is edited where it stands: click, type, Enter saves, Esc puts it back. */
export function Edit({ v = '', set: save, show, ph = 'Write here', as: Tag = 'span', className = '', style, multi, big, mode: im = 'text', label, start, onEnd }: EditProps) {
  const [on, setOn] = useState(!!start);
  const ref = useRef<HTMLElement>(null);
  const done = useRef(false);
  useEffect(() => {
    if (!on || !ref.current) return;
    done.current = false;
    const el = ref.current;
    el.textContent = v;
    el.focus({ preventScroll: true });
    const r = document.createRange(); r.selectNodeContents(el);
    if (im === 'text' && !start && v.length > 24) r.collapse(false);
    const s = getSelection(); s?.removeAllRanges(); s?.addRange(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  const end = (keep: boolean) => {
    if (done.current) return;
    done.current = true;
    const t = (ref.current?.innerText ?? '').replace(/\u00a0/g, ' ').replace(multi ? /\n{3,}/g : /\s+/g, multi ? '\n\n' : ' ').trim();
    setOn(false);
    if (keep && t !== v) save(t);
    onEnd?.();
  };
  if (on) return (
    <>
      <Tag key="e" ref={ref} className={`${className} ed on`} style={style} contentEditable="plaintext-only" suppressContentEditableWarning role="textbox" aria-label={label ?? ph} inputMode={im} spellCheck={im === 'text'}
        onClick={(e: any) => { e.stopPropagation(); e.preventDefault(); }} onBlur={() => end(true)}
        onKeyDown={(e: any) => { e.stopPropagation(); if (e.key === 'Enter' && !(multi && e.shiftKey)) { e.preventDefault(); end(true); } if (e.key === 'Escape') { e.preventDefault(); end(false); } }} />
      {big && <span className="edbar" onMouseDown={(e) => e.preventDefault()}><button className="btn s" onClick={() => end(true)}>Save</button><button className="btn s w" onClick={() => end(false)}>Put it back</button></span>}
    </>
  );
  const empty = !v && show === undefined;
  return (
    <Tag key="v" className={`${className} ed ${empty ? 'none' : ''}`} style={style} role="button" tabIndex={0} title="Click to edit" aria-label={`${label ?? (typeof show === 'string' ? show : v || ph)}, edit`}
      onClick={(e: any) => { e.stopPropagation(); e.preventDefault(); setOn(true); }}
      onKeyDown={(e: any) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setOn(true); } }}>
      {show ?? (v || ph)}
    </Tag>
  );
}
