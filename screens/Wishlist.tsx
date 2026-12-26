'use client';
import { SIGN } from '@/lib/env';
import { useEffect, useState } from 'react';
import { ArrowSquareOut, Flag, Gift, HourglassMedium, Image as Pic, LinkSimple, PiggyBank, Plus, CreditCard } from '@phosphor-icons/react';
import { active, wishState } from '@/lib/model';
import { eur } from '@/lib/money';
import { act, add, all, drop, set, type Item } from '@/lib/store';
import { today } from '@/lib/year';
import { AddPhoto, Av, Chips, Choose, Close, cut, go, Modal, nameOf, nextWho, Num, person, Photo, Row, Sum, useMe } from '@/ui/kit';
import { cents } from '@/lib/money';
import { Edit, L, T, W } from '@/ui/words';
import { More } from './Goals';

const BG = ['#dcefe3', '#cfe8f2', '#fff0c2', '#ffe3d3', '#e6e3f5'];
export const safeLink = (s?: string) => { if (!s) return null; try { const u = new URL(/^[a-z]+:/i.test(s) ? s : `https://${s}`); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null; } catch { return null; } };
/** A shop address often carries the name of the thing. */
const guess = (s: string) => { const l = safeLink(s); if (!l) return ''; const part = new URL(l).pathname.split('/').map(decode).filter((x) => /[a-z]{3,}[-_ ][a-z0-9]/i.test(x)).sort((a, b) => b.length - a.length)[0]; if (!part) return ''; const t = part.replace(/\.\w+$/, '').replace(/[-_+]+/g, ' ').replace(/\b\d{4,}\b/g, '').trim(); return t.charAt(0).toUpperCase() + t.slice(1, 60); };
const decode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

export default function Wishlist() {
  const [f, setF] = useState('all');
  const [fresh, setFresh] = useState(false);
  const [edit, setEdit] = useState<string | null>(null);
  useEffect(() => { if (location.search.includes('new')) { setFresh(true); go('/wishlist', true); } }, []);
  const wishes = all('wish').filter((w) => !w.bought), ready = wishes.filter((w) => wishState(w).ready);
  const list = wishes.filter((w) => (f === 'all' ? true : f === 'ready' ? ready.includes(w) : w.who === f)).sort((a, b) => Number(wishState(b).ready) - Number(wishState(a).ready));
  const sum = wishes.reduce((s, w) => s + (w.price ?? 0), 0), one = all('wish').find((w) => w.id === edit);
  return (
    <main className="page pink">
      <div className="head"><div><T as="h1">Wishlist</T><T as="p">A wish waits until its condition comes true. Then you can buy it calmly.</T></div><button className="btn" onClick={() => setFresh(true)}><Plus size={18} weight="bold" /><W>Hang a wish</W></button></div>
      {wishes.length > 1 && <Chips paper v={f} set={setF} list={[['all', L('All {n}', { n: wishes.length })], ['ready', L('Ready now {n}', { n: ready.length })], ['a', person('a').name], ['b', person('b').name]]} />}
      {list.length === 0
        ? <><Rope /><div className="nowish"><div><T as="h2">Nothing hangs here yet</T><T as="p">See something you want? Hang it here with a link instead of buying it tonight.</T></div><img src={cut('flam')} alt="" /></div></>
        : <div className="line5">{list.map((w, i) => <Wish key={w.id} w={w} i={i} edit={() => setEdit(w.id)} />)}</div>}
      {wishes.length > 0 && <div className="wsum"><h2>{wishes.length === 1 ? L('One wish, {sum}', { sum: eur(sum) }) : L('{n} wishes, {sum} in all', { n: wishes.length, sum: eur(sum) })}</h2><T as="p">Wishes are not in your budget. When one is bought it moves to Money by itself, so nothing is written twice.</T></div>}
      {all('wish').some((w) => w.bought) && <><T as="h3" className="hh">Came true</T><div className="chips">{all('wish').filter((w) => w.bought).map((w) => <span key={w.id} className="chip paper">{w.title}<button className="bare gr" onClick={() => act('Back on the rope', () => { set(w.id, { bought: null, entry: null }); if (w.entry) drop(w.entry); })}><W>Undo</W></button></span>)}</div></>}
      {fresh && <NewWish close={() => setFresh(false)} />}
      {one && <WishSheet w={one} close={() => setEdit(null)} />}
    </main>
  );
}
const Rope = () => <svg className="rope" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden><path d="M0 8 Q720 62 1440 8" fill="none" stroke="#fff" strokeWidth="4" vectorEffect="non-scaling-stroke" /></svg>;
function Wish({ w, i, edit }: { w: Item; i: number; edit: () => void }) {
  const s = wishState(w), link = safeLink(w.link);
  const buy = () => act('It is yours, and it is in Money', () => { const e = w.price ? add('entry', { title: w.title, amount: w.price, dir: 'out', cat: 'cat:rest', who: w.who ?? 'a', date: today(), done: true }) : null; set(w.id, { bought: today(), entry: e }); });
  return (
    <section className="hang" style={{ ['--i' as any]: i % 5 }}><i className="peg" /><div className="sheet wish">
      <button className="wpic" style={{ background: BG[i % 5] }} onClick={edit} aria-label={L('Open {name}', { name: w.title })}>{w.photo ? <Photo path={w.photo} /> : <Gift size={62} weight="duotone" color="#123b3a" />}</button><span className="wav"><Av w={w.who} x onClick={() => act('Changed', () => set(w.id, { who: nextWho(w.who) }))} /></span>
      <div className="f sb gap10 base"><Edit as="h4" v={w.title} set={(t) => t && act('Saved', () => set(w.id, { title: t }))} /><b className="n"><Sum v={w.price} zero={L('price')} set={(c) => act('Saved', () => set(w.id, { price: Math.abs(c) || null }))} /></b></div>
      <button className="mu sm cond" onClick={edit}>{s.text}</button>
      <div className="f sb">{link ? <a href={link} target="_blank" rel="noopener noreferrer" className="gr sb6 sm f gap6"><LinkSimple size={16} weight="bold" /><W>Open shop</W></a> : <button className="link sm" onClick={edit}><W>Add a link</W></button>}<button className={`btn s ${s.ready ? 'co' : 'o'}`} disabled={!s.ready} onClick={buy}>{s.ready ? <W>Buy it</W> : <W>Not yet</W>}</button></div></div></section>
  );
}
const KINDS = [['days', 'After some days', 'If you still want it', HourglassMedium], ['goal', 'After a goal', 'Pick a flag', Flag], ['jar', 'When a jar is full', 'Pick a jar', PiggyBank], ['debt', 'After a debt closes', 'Pick a debt', CreditCard]] as const;
function Cond({ c, set: put }: { c: Record<string, any>; set: (c: Record<string, any>) => void }) {
  const lists: Record<string, Item[]> = { goal: active(), jar: all('jar').filter((j) => !j.docked), debt: all('debt') };
  return (
    <><div className="types">{KINDS.map(([k, a, b, I]) => <button type="button" key={k} className={c.t === k ? 'on' : ''} aria-pressed={c.t === k} disabled={k !== 'days' && !lists[k].length} onClick={() => put(k === 'days' ? { t: k, n: 30 } : { t: k, id: lists[k][0]?.id })}><I size={24} weight="bold" /><b>{L(a)}</b><span className="sm">{L(b)}</span></button>)}</div>
      <div style={{ marginTop: 10 }}>{c.t === 'days' ? <Row l={L('How many days')}><Num v={c.n ?? 30} set={(n) => put({ t: 'days', n: Math.max(0, Math.round(n ?? 30)) })} /></Row> : <Row l={L('Which one')}><Choose v={c.id} set={(id) => put({ t: c.t, id })} list={(lists[c.t] ?? []).map((x) => [x.id, x.title])} /></Row>}</div></>
  );
}
function NewWish({ close }: { close: () => void }) {
  const me = useMe();
  const [d, setD] = useState<Record<string, any>>({ link: '', title: '', price: '', who: me, cond: { t: 'days', n: 30 } });
  const put = (p: Record<string, any>) => setD((x) => ({ ...x, ...p }));
  return (
    <Modal close={close} label={L('New wish')} className="addm"><form onSubmit={(e) => { e.preventDefault(); if (!d.title.trim()) return; act('It hangs on the rope', () => add('wish', { title: d.title.trim(), link: safeLink(d.link) ?? undefined, price: Math.abs(cents(d.price) ?? 0) || undefined, who: d.who === 'both' ? undefined : d.who, cond: d.cond, since: today() })); close(); }}>
      <div className="f sb"><T as="h2">New wish</T><Close onClick={close} /></div>
      <label className="lb"><W>Link to the product</W><input data-first className="inp" inputMode="url" autoCapitalize="none" value={d.link} onChange={(e) => put({ link: e.target.value, ...(!d.title || d.title === guess(d.link) ? { title: guess(e.target.value) } : {}) })} placeholder={L('Paste it here, if there is one')} /></label>
      <div className="f gap10" style={{ alignItems: 'flex-end' }}><label className="lb grow"><W>What is it?</W><input className="inp" value={d.title} maxLength={80} onChange={(e) => put({ title: e.target.value })} /></label><label className="lb" style={{ width: 120 }}><W v={{ c: SIGN.trim() }}>{'Price, {c}'}</W><input className="inp n" inputMode="decimal" value={d.price} onChange={(e) => put({ price: e.target.value })} placeholder="0" /></label></div>
      <div className="lb"><W>When may you buy it?</W></div><Cond c={d.cond} set={(cond) => put({ cond })} />
      <div className="lb"><W>Whose wish?</W></div><Chips v={d.who} set={(who) => put({ who })} list={[['a', person('a').name], ['b', person('b').name], ['both', L('Both')]]} />
      <div className="f end" style={{ marginTop: 22 }}><button className="btn co" disabled={!d.title.trim()}><W>Hang it</W></button></div></form></Modal>
  );
}
function WishSheet({ w, close }: { w: Item; close: () => void }) {
  const save = (p: Record<string, any>) => act('Saved', () => set(w.id, p)), link = safeLink(w.link);
  return (
    <Modal close={close} label={w.title} className="addm"><div className="f sb gap10"><Edit as="h2" className="grow" v={w.title} set={(t) => t && save({ title: t })} /><More list={[[L('Remove'), () => { act('Wish removed', () => drop(w.id)); close(); }]]} /><Close onClick={close} /></div>
      <AddPhoto className="bigpic" set={(photo) => save({ photo })}>{w.photo ? <Photo path={w.photo} /> : <><Pic size={32} weight="bold" /><W>Add a picture</W></>}</AddPhoto>
      <Row l={L('Price')}><Sum v={w.price} set={(c) => save({ price: Math.abs(c) || null })} /></Row>
      <Row l={L('Link')}><Edit className="cutlink" mode="url" v={w.link} ph={L('Paste a link')} set={(t) => save({ link: safeLink(t) })} />{link && <a href={link} target="_blank" rel="noopener noreferrer" aria-label={L('Open shop')}><ArrowSquareOut size={18} weight="bold" color="#0f7a62" /></a>}</Row>
      <Row l={L('Whose')}><Choose v={w.who ?? 'both'} set={(v) => save({ who: v === 'both' ? null : v })} list={[['a', nameOf('a')], ['b', nameOf('b')], ['both', L('Both')]]} /></Row>
      <div className="lb"><W>When may you buy it?</W></div><Cond c={w.cond ?? { t: 'days', n: 30 }} set={(cond) => save({ cond })} />
      <Edit as="p" className="mu" style={{ marginTop: 12 }} v={w.note} multi ph={L('Notes: size, colour, why you want it')} set={(t) => save({ note: t || null })} /></Modal>
  );
}
