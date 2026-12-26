'use client';
import { SIGN } from '@/lib/env';
import { useState } from 'react';
import { CalendarBlank } from '@phosphor-icons/react';
import { lentLeft, cats, cents, everyday } from '@/lib/money';
import { act, add, all } from '@/lib/store';
import { inMonth, plus, today, ym } from '@/lib/year';
import { Chips, Choose, Close, DatePick, go, Modal, person, useMe, type Who } from '@/ui/kit';
import { L, T, W } from '@/ui/words';
import { inWeek, MAX_WEEK, thisWeek } from '@/lib/model';

/** One sheet for everything that moves money. */
export function AddEntry({ close, m, debt, jar, lent }: { close: () => void; m?: string; debt?: string; jar?: string; lent?: string }) {
  const me = useMe();
  const [kind, setKind] = useState<'out' | 'in' | 'jar' | 'debt' | 'lent'>(debt ? 'debt' : jar ? 'jar' : lent ? 'lent' : 'out');
  const [text, setText] = useState(() => {
    // all of it came back, unless they pay in parts
    const l = lent ? all('lent').find((x) => x.id === lent) : undefined, v = l ? Math.min(l.monthly || Infinity, lentLeft(l, all('entry'))) : 0;
    return v ? String(v / 100) : '';
  });
  const [cat, setCat] = useState<string | undefined>();
  const [to, setTo] = useState<string | undefined>(debt ?? jar ?? lent);
  const [gave, setGave] = useState(true);
  const [acc, setAcc] = useState<string | undefined>();
  const [who, setWho] = useState<Who>(me);
  const [date, setDate] = useState(m && m !== ym(today()) ? inMonth(m, 1) : today());
  const [note, setNote] = useState('');
  const [rep, setRep] = useState(false);
  const list = cats(all).filter((c) => c.dir === kind), jars = all('jar').filter((j) => !j.docked), debts = all('debt'), lents = all('lent');
  const sum = cents(text), future = date > today();
  const target = kind === 'jar' ? jars.find((j) => j.id === to) ?? jars[0] : kind === 'debt' ? debts.find((d) => d.id === to) ?? debts[0] : kind === 'lent' ? lents.find((l) => l.id === to) ?? lents[0] : undefined;
  // with several accounts the everyday one is taken, unless another is chosen
  const mine = all('account').filter((a) => a.who === who), from = mine.find((a) => a.id === acc) ?? everyday(mine, who);
  const ok = !!sum && (kind === 'out' || kind === 'in' || !!target);
  const save = () => {
    if (!ok || !sum) return;
    const c = cat ?? list[kind === 'in' ? 0 : list.length - 1]?.id, base = { amount: Math.abs(sum), who, ...(mine.length > 1 ? { acc: from?.id } : {}) };
    act(L(kind === 'in' ? 'Income added' : kind === 'out' ? 'Expense added' : kind === 'jar' ? 'In the jar' : kind === 'lent' ? (gave ? 'Good, it came back' : 'Written down') : 'Payment recorded'), () => {
      if (kind === 'jar') add('entry', { ...base, title: note || target!.title, date, dir: 'out', jar: target!.id, done: !future, plan: target!.monthly && !used(target!.id, date) ? `${target!.id}@${ym(date)}` : undefined });
      else if (kind === 'debt') add('entry', { ...base, title: note || target!.title, date, dir: 'out', debt: target!.id, done: !future, plan: (target!.payment || target!.extra) && !used(target!.id, date) ? `${target!.id}@${ym(date)}` : undefined });
      else if (kind === 'lent') add('entry', { ...base, title: note || target!.title, date, dir: gave ? 'in' : 'out', lent: target!.id, done: !future, plan: gave && (target!.date || target!.monthly) && !used(target!.id, date) ? `${target!.id}@${ym(date)}` : undefined });
      else {
        const title = note || cats(all).find((x) => x.id === c)?.name;
        const r = rep ? add('recur', { title, dir: kind, amount: base.amount, cat: c, who, day: Number(date.slice(8)), from: ym(date) }) : undefined;
        add('entry', { ...base, title: note || undefined, date, dir: kind, cat: c, done: !future, recur: r, plan: r ? `${r}@${ym(date)}` : undefined });
      }
    });
    close();
  };
  return (
    <Modal close={close} label={L('Add')} className="addm">
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="f sb"><T as="h2">Add</T><Close onClick={close} /></div>
        <div style={{ marginTop: 14 }}><Chips v={kind} set={setKind} list={[['out', L('Expense')], ['in', L('Income')], ['jar', L('To a jar')], ['debt', L('Debt payment')], ...(lents.length ? [['lent', L('Owed to us')] as ['lent', string]] : [])]} /></div>
        <label className="sumbox gl"><span>{SIGN.trim()}</span><input data-first inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, ''))} placeholder="0" aria-label={L('Sum')} size={Math.max(2, text.length || 1)} /></label>
        {(kind === 'out' || kind === 'in') && <><div className="lb"><W>{kind === 'in' ? 'Where from?' : 'What was it for?'}</W></div><Chips v={cat} set={setCat} list={list.map((c) => [c.id, c.name])} /></>}
        {(kind === 'jar' || kind === 'debt') && <><div className="lb"><W>{kind === 'jar' ? 'Which jar?' : 'Which debt?'}</W></div>{target ? <Chips v={target.id} set={setTo} list={(kind === 'jar' ? jars : debts).map((x) => [x.id, x.title])} /> : <button type="button" className="link" onClick={() => { close(); go('/money/debts'); }}><W>There is none yet, make one</W></button>}</>}
        {kind === 'lent' && target && <><div className="lb"><W>Who?</W></div><Chips v={target.id} set={setTo} list={lents.map((x) => [x.id, x.title])} /><div style={{ marginTop: 10 }}><Chips v={gave ? 'in' : 'out'} set={(v) => setGave(v === 'in')} list={[['in', L('They gave it back')], ['out', L('We lent more')]]} /></div></>}
        <div className="two2"><div><div className="lb"><W>{kind === 'in' ? 'Whose?' : kind === 'lent' && gave ? 'Who got it?' : 'Who paid?'}</W></div><Chips v={who} set={setWho} list={[['a', person('a').name], ['b', person('b').name]]} />{mine.length > 1 && <div className="sm" style={{ marginTop: 9 }}><span className="mu">{L('Account')}: </span><Choose v={from?.id} set={setAcc} list={mine.map((a) => [a.id, a.title])} /></div>}</div>
          <div><div className="lb"><W>When?</W></div><div className="chips"><button type="button" className={`chip ${date === today() ? 'on' : ''}`} onClick={() => setDate(today())}><W>Today</W></button><button type="button" className={`chip ${date === plus(today(), -1) ? 'on' : ''}`} onClick={() => setDate(plus(today(), -1))}><W>Yesterday</W></button><span className={`chip ${date !== today() && date !== plus(today(), -1) ? 'on' : ''}`}><CalendarBlank size={16} weight="bold" /><DatePick v={date !== today() && date !== plus(today(), -1) ? date : null} ph={L('Date')} set={(d) => d && setDate(d)} /></span></div></div></div>
        <label className="lb"><W>Note, if you want one</W><input className="inp" value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} /></label>
        <div className="f sb wrap gap10" style={{ marginTop: 22 }}>{kind === 'out' || kind === 'in' ? <label className="f gap10 sb6" style={{ cursor: 'pointer' }}><input type="checkbox" className="cbox" checked={rep} onChange={(e) => setRep(e.target.checked)} /><W>Repeats every month</W></label> : <span />}<button className="btn co" disabled={!ok}>{L(future ? 'Plan it' : kind === 'in' ? 'Add income' : kind === 'out' ? 'Add expense' : kind === 'jar' ? 'Put in the jar' : kind === 'lent' ? (gave ? 'It came back' : 'Lend') : 'Record payment')}</button></div>
      </form>
    </Modal>
  );
}
const used = (id: string, date: string) => all('entry').some((e) => e.plan === `${id}@${ym(date)}`);

/** The plus button on the phone. */
export function AddAny({ close }: { close: () => void }) {
  const me = useMe();
  const [entry, setEntry] = useState(false);
  const [task, setTask] = useState('');
  if (entry) return <AddEntry close={close} />;
  const to = (p: string) => { close(); go(p); };
  return (
    <Modal close={close} label={L('Add')} className="anym"><div className="f sb"><T as="h2">Add</T><Close onClick={close} /></div>
      <button className="btn co big" data-first onClick={() => setEntry(true)}><W>Money: spent or received</W></button>
      <form className="f gap10" style={{ marginTop: 14 }} onSubmit={(e) => { e.preventDefault(); if (!task.trim()) return; const free = inWeek().filter((t) => t.who === me).length < MAX_WEEK; act(L(free ? 'In this week' : 'In Waiting, the week is full'), () => add('task', { title: task.trim(), who: me, ...(free ? { week: thisWeek() } : {}) })); close(); }}><input className="inp grow" value={task} onChange={(e) => setTask(e.target.value)} placeholder={L('A task in a few words')} aria-label={L('A task')} /><button className="btn" disabled={!task.trim()}><W>Add</W></button></form>
      <div className="anyg"><button className="btn o" onClick={() => to('/goals/new')}><W>Goal</W></button><button className="btn o" onClick={() => to('/papers/new')}><W>Paper</W></button><button className="btn o" onClick={() => to('/wishlist?new=1')}><W>Wish</W></button><button className="btn o" onClick={() => to('/check-in')}><W>Check-in</W></button></div></Modal>
  );
}
