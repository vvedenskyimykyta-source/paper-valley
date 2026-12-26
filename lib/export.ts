import { CUR, NAME, YEAR } from './env';
import { cats, lentLeft } from './money';
import { progress, sphere, wishState } from './model';
import { all, get } from './store';
import { MONTHS } from './time';
import { workbook } from './xlsx';

/** Everything the two of you wrote, in one Excel file. */
export function everything(nameOf: (w?: string) => string) {
  const eur = (c?: number) => (c || c === 0 ? c / 100 : null), title = (id?: string) => get(id)?.title ?? '', cat = (id?: string) => cats(all).find((c) => c.id === id)?.name ?? '';
  const bytes = workbook([
    { name: 'Goals', head: ['Goal', 'Whose', 'Main', 'Place', 'Month', 'State', 'How far', 'Reward', 'Budget'], rows: all('goal').map((g) => [g.title, nameOf(g.owner), !!g.main, sphere(g.sphere).name, MONTHS[g.month] ?? '', g.status ?? 'active', progress(g).text, g.reward, eur(g.cost)]) },
    { name: 'Steps', head: ['Step', 'Goal', 'Date', 'Whose', 'Done'], rows: all('step').map((s) => [s.title, title(s.goal), s.date, nameOf(s.who), s.done]) },
    { name: 'Tasks', head: ['Task', 'Whose', 'Week of', 'Goal', 'Done', 'Repeats'], rows: all('task').map((t) => [t.title, nameOf(t.who), t.week, title(t.goal), t.done, t.repeat]) },
    { name: 'Papers', head: ['Paper', 'Whose', 'Runs out', 'Where', 'Note'], rows: all('paper').map((p) => [p.title, nameOf(p.who), p.runsOut, p.where, p.note]) },
    { name: 'Money', head: ['Date', 'What', 'Category', 'Whose', `Sum, ${CUR}`, 'Debt, jar or loan', 'Happened'], rows: all('entry').sort((a, b) => a.date.localeCompare(b.date)).map((e) => [e.date, e.title, cat(e.cat), nameOf(e.who), (e.dir === 'in' ? 1 : -1) * (e.amount / 100), title(e.debt ?? e.jar ?? e.lent), !!e.done]) },
    { name: 'Regular', head: ['What', 'In or out', 'Category', 'Whose', `Sum, ${CUR}`, 'Day', 'Every, months', 'From', 'To'], rows: all('recur').map((r) => [r.title, r.dir, cat(r.cat), nameOf(r.who), eur(r.amount), r.day, r.every ?? 1, r.from, r.to]) },
    { name: 'Accounts', head: ['Account', 'Whose', `Opening, ${CUR}`, 'From'], rows: all('account').map((a) => [a.title, nameOf(a.who), eur(a.opening), a.from]) },
    { name: 'Debts', head: ['Debt', 'Currency', 'Last balance', 'On', 'Interest, %', 'A month', 'Extra'], rows: all('debt').map((d) => { const h = [...(d.hist ?? [])].sort((a: any, b: any) => a.d.localeCompare(b.d)).at(-1); return [d.title, d.cur ?? 'EUR', eur(h?.b), h?.d, d.apr, eur(d.payment), eur(d.extra)]; }) },
    { name: 'Jars', head: ['Jar', `Target, ${CUR}`, 'A month', 'Docked'], rows: all('jar').map((j) => [j.title, eur(j.target), eur(j.monthly), j.docked]) },
    { name: 'Owed to us', head: ['Who or what', `Still to come, ${CUR}`, 'Date', 'A month', 'Whose'], rows: all('lent').map((l) => [l.title, eur(lentLeft(l, all('entry'))), l.date, eur(l.monthly), nameOf(l.who)]) },
    { name: 'Wishlist', head: ['Wish', `Price, ${CUR}`, 'Link', 'Whose', 'When', 'Bought'], rows: all('wish').map((w) => [w.title, eur(w.price), w.link, nameOf(w.who), wishState(w).text, w.bought]) },
    { name: 'Check-ins', head: ['Week of', ...(['a', 'b'] as const).flatMap((w) => [`${nameOf(w)}, energy`, `${nameOf(w)}, own time`, `${nameOf(w)}, good`])], rows: all('checkin').map((c) => [c.id.slice(8), ...(['a', 'b'] as const).flatMap((w) => [c[w]?.energy, c[w]?.self, c[w]?.good])]) },
    { name: 'Notes', head: ['Note', 'Goal'], rows: all('note').map((n) => [n.text, title(n.on)]) },
    { name: 'Rewards', head: ['Reward', 'Whose', 'Used'], rows: all('reward').map((r) => [r.text, nameOf(r.who), r.used ?? 0]) },
  ]);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = `${NAME.toLowerCase().replace(/\W+/g, '-')}-${YEAR}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
