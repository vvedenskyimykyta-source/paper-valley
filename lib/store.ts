'use client';
import { useSyncExternalStore } from 'react';
import { BASE, DEMO } from './env';
import { db } from './browser';
import { sample } from './sample';

/** Everything in the hub is an item: an id, a kind and its fields. */
export type Item = { id: string; kind: string; at: string; [field: string]: any };
type Row = { id: string; kind: string; data: Record<string, any>; gone: boolean; created_at: string };
type Write = { id: string; kind: string; patch: Record<string, any>; gone: boolean };

let items = new Map<string, Item>();
let snap: { items: Map<string, Item>; ready: boolean; late: boolean; toast: Toast | null } = { items, ready: false, late: false, toast: null };
export type Toast = { text: string; undo?: () => void; key: number };
const ears = new Set<() => void>();
const tell = (p: Partial<typeof snap> = {}) => { snap = { ...snap, items, ...p }; ears.forEach((f) => f()); };
const listen = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };

export const useHub = () => useSyncExternalStore(listen, () => snap, () => snap);
export const get = (id?: string | null): Item | undefined => (id ? items.get(id) : undefined);
export const all = (kind: string): Item[] => [...items.values()].filter((i) => i.kind === kind).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.at.localeCompare(b.at) || a.id.localeCompare(b.id));

const clean = (o: Record<string, any>) => { for (const k in o) if (o[k] === null || o[k] === undefined) delete o[k]; return o; };
const fromRow = (r: Row): Item => ({ ...r.data, id: r.id, kind: r.kind, at: r.created_at });

/* ---------- writing: shown at once, sent in order, tried again until it lands ---------- */
let queue: Write[] = [];
let sending = false;

function put(w: Write) {
  const was = items.get(w.id);
  items = new Map(items);
  if (w.gone) items.delete(w.id);
  else items.set(w.id, clean({ at: new Date().toISOString(), ...was, ...w.patch, id: w.id, kind: w.kind }) as Item);
  queue.push(w);
  tell();
  void send();
}

async function send() {
  if (sending) return;
  sending = true;
  while (queue.length) {
    const w = queue[0];
    let ok = true;
    if (DEMO) keepDemo();
    else {
      try {
        const { error, status } = await db().rpc('patch_item', { p_id: w.id, p_kind: w.kind, p_patch: w.patch, p_gone: w.gone });
        if (error) { ok = false; if (status === 401 || status === 403) location.assign(`${BASE}/login`); }
      } catch { ok = false; }
    }
    if (ok) { queue.shift(); if (snap.late) tell({ late: false }); }
    else { tell({ late: true }); await new Promise((r) => setTimeout(r, 4000)); }
  }
  sending = false;
}
if (typeof window !== 'undefined') window.addEventListener('beforeunload', (e) => { if (queue.length && !DEMO) e.preventDefault(); });

/* ---------- undo: one step is everything a person did with one tap ---------- */
let step: Write[] | null = null;
const steps: Write[][] = [];
function record(id: string, kind: string, patch: Record<string, any>) {
  if (!step) return;
  const was = items.get(id);
  const back: Record<string, any> = {};
  for (const k in patch) back[k] = was?.[k] ?? null;
  step.unshift({ id, kind, patch: back, gone: !was });
}

/** Runs the changes as one step and offers to undo it. */
export function act(text: string, change: () => void) {
  step = [];
  try { change(); } finally {
    const mine = step; step = null;
    if (mine.length) { steps.push(mine); if (steps.length > 40) steps.shift(); say(text, () => undo(mine)); }
  }
}
export function undo(which?: Write[]) {
  const s = which ?? steps[steps.length - 1];
  if (!s) return;
  const i = steps.indexOf(s);
  if (i < 0) return;
  steps.splice(i, 1);
  s.forEach(put);
  say('Put back');
}
let toasts = 0, timer: ReturnType<typeof setTimeout>;
export function say(text: string, back?: () => void) {
  clearTimeout(timer);
  tell({ toast: { text, undo: back, key: ++toasts } });
  timer = setTimeout(() => tell({ toast: null }), back ? 7000 : 2200);
}
export const hush = () => { clearTimeout(timer); tell({ toast: null }); };

export function set(id: string, patch: Record<string, any>, kind?: string) {
  const k = kind ?? items.get(id)?.kind;
  if (!k) return;
  record(id, k, patch);
  put({ id, kind: k, patch, gone: false });
}
export function add(kind: string, data: Record<string, any>, id = `${kind}:${crypto.randomUUID().slice(0, 13)}`) {
  record(id, kind, data);
  put({ id, kind, patch: clean({ ...data }), gone: false });
  return id;
}
export function drop(id: string) {
  const was = items.get(id);
  if (!was) return;
  step?.unshift({ id, kind: was.kind, patch: {}, gone: false });
  // the fields stay in the database, so bringing it back is only a flag; here they are kept for the undo
  if (step) { const { id: _i, kind: _k, at: _a, ...rest } = was; step[0].patch = rest; }
  put({ id, kind: was.kind, patch: {}, gone: true });
}

/* ---------- reading ---------- */
async function load() {
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from('items').select('id,kind,data,gone,created_at').eq('gone', false).order('id').range(from, from + 999);
    if (error) throw error;
    rows.push(...(data as Row[]));
    if (data.length < 1000) break;
  }
  const next = new Map(rows.map((r) => [r.id, fromRow(r)]));
  for (const w of queue) {
    if (w.gone) next.delete(w.id);
    else next.set(w.id, clean({ at: new Date().toISOString(), ...next.get(w.id), ...w.patch, id: w.id, kind: w.kind }) as Item);
  }
  items = next;
  tell({ ready: true });
}

function hear(r: Row) {
  if (!r?.id) return;
  items = new Map(items);
  if (r.gone) items.delete(r.id);
  else {
    let it = fromRow(r);
    for (const w of queue) if (w.id === r.id && !w.gone) it = clean({ ...it, ...w.patch }) as Item;
    if (queue.some((w) => w.id === r.id && w.gone)) items.delete(r.id); else items.set(r.id, it);
  }
  tell();
}

export function open(): () => void {
  if (DEMO) {
    let kept: Item[] | null = null;
    try { kept = JSON.parse(localStorage.getItem('hub-demo') ?? 'null'); } catch { /* read-only or broken, the example is shown */ }
    items = new Map((kept ?? sample()).map((i) => [i.id, i]));
    tell({ ready: true });
    return () => {};
  }
  let alive = true;
  let wait: ReturnType<typeof setTimeout>;
  const again = () => { load().catch(() => { if (alive) wait = setTimeout(again, 4000); }); };
  again();
  const ch = db().channel('items')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, (m: any) => hear(m.new as Row))
    .subscribe((s: string) => { if (s === 'SUBSCRIBED') again(); });
  const wake = () => { if (document.visibilityState === 'visible') again(); };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  return () => { alive = false; clearTimeout(wait); void db().removeChannel(ch); document.removeEventListener('visibilitychange', wake); window.removeEventListener('online', wake); };
}

/** The demo again as it was, or a hub with nothing in it. */
export function restart(empty: boolean) {
  items = new Map((empty ? [] : sample()).map((i) => [i.id, i]));
  steps.length = 0;
  keepDemo();
  say(empty ? 'A blank year. Write the first goal' : 'The example is back');
}
function keepDemo() { try { localStorage.setItem('hub-demo', JSON.stringify([...items.values()])); } catch { /* full */ } }

/* ---------- photos: made small here, kept in a private folder ---------- */
const seen = new Map<string, { url: string; till: number }>();
export async function keepPhoto(file: File): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, (DEMO ? 500 : 1600) / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  if (DEMO) return c.toDataURL('image/jpeg', 0.7);
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('photo'))), 'image/jpeg', 0.84));
  const path = `${crypto.randomUUID()}.jpg`;
  const { error } = await db().storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw error;
  return path;
}
export async function photoUrl(path: string): Promise<string> {
  if (path.startsWith('data:image/')) return path;
  const kept = seen.get(path);
  if (kept && kept.till > Date.now()) return kept.url;
  const { data, error } = await db().storage.from('photos').createSignedUrl(path, 3600);
  if (error) throw error;
  seen.set(path, { url: data.signedUrl, till: Date.now() + 3_000_000 });
  return data.signedUrl;
}
