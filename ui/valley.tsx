'use client';
import { BASE } from '@/lib/env';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import pins from '@/lib/pins.json';

type Layer = { t: number; u: number; r: number[][] };
const P = pins as unknown as Record<'y' | 'p', Layer[]>;
const query = '(max-width: 760px)';
export const usePhone = () => useSyncExternalStore((f) => { const m = matchMedia(query); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => matchMedia(query).matches, () => false);

export type Spot = { x: number; y: number; u: number };
const FLOOR = { y: 77.5, p: 73.5 };
/** A point on the hill of a month, dx steps left or right of the path. In percent of the picture. */
export function spot(k: 'y' | 'p', layer: number, dx = 0): Spot {
  const l = P[k][Math.max(0, Math.min(11, layer))];
  const x = Math.max(-6, Math.min(6, l.t + dx));
  let i = l.r.findIndex((p) => p[0] >= x);
  if (i <= 0) i = 1;
  const a = l.r[i - 1], b = l.r[i], f = (x - a[0]) / (b[0] - a[0] || 1);
  return { x: a[1] + (b[1] - a[1]) * f, y: Math.min(FLOOR[k] - (layer === 0 ? 0 : layer === 1 ? 2.5 : 5), a[2] + (b[2] - a[2]) * f), u: l.u };
}
export const summit = (k: 'y' | 'p'): Spot => (k === 'y' ? { x: 61.7, y: 14.9, u: 4.2 } : { x: 67.3, y: 32.6, u: 10 });
/** The place on the path after n Sundays out of the whole year. */
export function walk(k: 'y' | 'p', n: number, of: number): Spot {
  const f = Math.min(11, (n / of) * 12), i = Math.floor(f), a = spot(k, i, 0.15), b = spot(k, Math.min(11, i + 1), 0.15), t = f - i;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, u: a.u + (b.u - a.u) * t };
}

/** The paper valley: hills of the months that were lived have their colour, the rest are still white. */
export function Valley({ month, dusk, children }: { month: number; dusk?: boolean; children?: (k: 'y' | 'p') => ReactNode }) {
  const phone = usePhone(), k = phone ? 'p' : 'y';
  const src = `${BASE}/art/${dusk && !phone ? 'd' : k}${Math.max(0, Math.min(11, month))}.webp`;
  const [stack, setStack] = useState([src]);
  useEffect(() => {
    if (stack[stack.length - 1] === src) return;
    let on = true;
    const im = new Image();
    im.src = src;
    const show = () => on && setStack((s) => [...s.slice(-1), src]);
    im.decode().then(show, show);
    return () => { on = false; };
  }, [src, stack]);
  return (
    <div className={`land ${phone ? 'tall' : ''} ${dusk ? 'dusk' : ''}`}>
      {stack.map((s) => <img key={s} src={s} alt="" className="hills" draggable={false} />)}
      {dusk && phone && <i className="night" />}
      {children?.(k)}
    </div>
  );
}
