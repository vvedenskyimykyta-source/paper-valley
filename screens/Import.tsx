'use client';
import { CUR, SIGN } from '@/lib/env';
import { useMemo, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react';
import { eur, planned } from '@/lib/money';
import { read, stem, type Found } from '@/lib/csv';
import { act, add, all, say as toast, set } from '@/lib/store';
import { nextYm, short, today, ym } from '@/lib/year';
import { A, Chips, Choose, go, Num, person, useMe, type Who } from '@/ui/kit';
import { L, T, W } from '@/ui/words';
import { catList } from './Money';

export default function Import() {
  const me = useMe();
  const [who, setWho] = useState<Who>(me);
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [fx, setFx] = useState<number | null>(null);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [forget, setForget] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState(false);
  const res = useMemo(() => {
    if (!file) return null;
    const plans = [ym(today()), nextYm(ym(today()), -1), nextYm(ym(today()), -2)].flatMap((m) => planned(all, m));
    return read(file.text, { who, fx: fx ?? 1, entries: all('entry'), rules: all('rule'), plans });
  }, [file, who, fx]);
  const load = async (f?: File) => {
    if (!f) return;
    if (/\.(xlsx?|pdf)$/i.test(f.name)) return toast(L('Save the statement as CSV in your bank app first'));
    const buf = await f.arrayBuffer();
    let text = new TextDecoder('utf-8').decode(buf);
    if (text.includes('\uFFFD')) text = new TextDecoder('windows-1251').decode(buf);
    setPick({}); setForget({}); setFile({ name: f.name, text });
  };
  const chooser = (t: string, cls = 'btn co') => <label className={cls} style={{ cursor: 'pointer' }}><DownloadSimple size={18} weight="bold" /><W>{t}</W><input type="file" accept=".csv,.txt,.tsv,text/csv" className="hid" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} /></label>;
  const fresh = res?.found.filter((f) => !f.dup) ?? [], ask = fresh.filter((f) => !f.known), sure = fresh.filter((f) => f.known);
  const abroad = !!res?.cur && ![CUR, SIGN.trim()].includes(res.cur.toUpperCase());
  const save = () => {
    act(L('{n} entries added', { n: fresh.length }), () => {
      const known = new Set(all('rule').map((r) => r.match));
      for (const f of fresh) {
        const cat = pick[f.hash] ?? f.cat ?? (f.dir === 'in' ? 'cat:extra' : 'cat:rest');
        const p = f.plan ? planned(all, ym(f.date)).concat(planned(all, nextYm(ym(f.date), -1)), planned(all, nextYm(ym(f.date)))).find((x) => x.key === f.plan) : undefined;
        if (p?.entry) set(p.entry, { done: true, amount: f.amount, date: f.date, hash: f.hash });
        else add('entry', { title: p?.title ?? f.text, date: f.date, amount: f.amount, dir: f.dir, who, hash: f.hash, done: true, ...(p ? { plan: p.key, recur: p.recur, debt: p.debt, jar: p.jar, lent: p.lent, cat: p.cat } : { cat }) });
        const m = stem(f.text);
        if (pick[f.hash] && !forget[f.hash] && m && !known.has(m)) { known.add(m); add('rule', { match: m, cat, dir: f.dir }); }
      }
    });
    go('/money');
  };
  const Line = ({ f, asked }: { f: Found; asked?: boolean }) => (
    <div className="line ent n"><span className="mu date">{short(f.date)}</span><span className="sb6 grow">{f.text}</span><b className={`sumc ${f.dir === 'in' ? 'gr' : ''}`}>{f.dir === 'in' ? '+' : '-'}{eur(f.amount, true)}</b>
      <span className="catc">{f.plan ? <span className="chip s">{L('From the plan')}</span> : <Choose v={pick[f.hash] ?? f.cat} set={(v) => { setPick({ ...pick, [f.hash]: v }); }} ph={L('Choose a category')} list={catList(f.dir)} />}</span>
      {asked && <label className="f gap6 sm sb6 rem"><input type="checkbox" className="cbox" checked={!!pick[f.hash] && !forget[f.hash]} disabled={!pick[f.hash]} onChange={(e) => setForget({ ...forget, [f.hash]: !e.target.checked })} /><W>Remember this</W></label>}</div>);
  return (
    <main className="page sea"><div className="mhead"><T as="h1">Import a statement</T><div className="f sb wrap gap10"><p className="sb6">{file ? `${file.name}, ${person(who).name}` : L('A CSV file from any bank app.')}</p><div className="f gap10 wrap"><Chips paper v={who} set={setWho} list={[['a', person('a').name], ['b', person('b').name]]} />{file && chooser('Choose another file', 'btn w')}</div></div></div>
      {!file && <section className="sheet pad imp"><T as="h2">Bring one file, the hub does the sorting</T><T as="p" className="mu">Most banks can save a statement as CSV. The file is read here in your browser. Lines you already have are skipped.</T><div style={{ marginTop: 20 }}>{chooser('Choose a file')}</div></section>}
      {file && !res && <section className="sheet pad imp"><T as="h2">This file does not look like a statement</T><T as="p" className="mu">The hub looks for a date, a description and a sum. Try to save the statement as CSV again, with column names.</T></section>}
      {res && <>
        {abroad && !fx && <section className="sheet pad sun" style={{ marginBottom: 20 }}><div className="f gap10 wrap"><h4>{L('This card is in {c}. How much {c} is one {e}?', { c: res.cur!, e: CUR })}</h4><div className="inp n" style={{ width: 130 }}><Num v={fx} ph={L('rate')} set={(n) => setFx(n && n > 0 ? n : null)} /></div></div></section>}
        <section className="sheet stats">{([[res.found.length, 'lines in the file', '#123b3a'], [sure.length, 'sorted by the hub', '#0f7a62'], [ask.length, 'need your eye', '#b5321a'], [res.found.length - fresh.length, 'already in the hub, skipped', '#4b6968']] as const).map(([n, t, c]) => <div key={t}><span className="gl n" style={{ color: c }}>{n}</span><span className="sb6">{L(t)}</span></div>)}</section>
        <section className="sheet pad">
          {ask.length > 0 && <><div className="f sb wrap"><T as="h2">Check these lines</T><T className="mu" as="span">Your answer becomes a rule for next time</T></div>{ask.map((f) => <Line key={f.hash} f={f} asked />)}</>}
          {sure.length > 0 && <><T as="h4" className="mu" style={{ margin: '18px 0 4px' }}>Sorted by the hub</T>{(open ? sure : sure.slice(0, 4)).map((f) => <Line key={f.hash} f={f} />)}{sure.length > 4 && !open && <button className="link" style={{ marginTop: 10 }} onClick={() => setOpen(true)}>{L('Show the other {n}', { n: sure.length - 4 })}</button>}</>}
          {fresh.length === 0 && <T as="h3">Everything from this file is already here</T>}
          <div className="f gap10 end" style={{ marginTop: 20 }}><A to="/money" className="btn o"><W>Cancel</W></A><button className="btn co" disabled={!fresh.length || (abroad && !fx)} onClick={save}>{L('Add {n} entries', { n: fresh.length })}</button></div>
        </section></>}
    </main>
  );
}
