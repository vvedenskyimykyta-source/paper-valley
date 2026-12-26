import { DAY, YEAR } from './env.ts';
import type { Item } from './store';
import { inMonth, lastDay, plus, weekNo, weekOf, ymOf } from './time.ts';

/** Two people who do not exist, half a year in. Every name and number here is made up. */
export function sample(now = DAY || `${YEAR}-06-16`): Item[] {
  const out: Item[] = [], y = (rest: string) => `${YEAR}-${rest}`, k0 = Number(now.slice(5, 7)) - 1;
  let n = 0, seed = 7;
  const put = (kind: string, id: string, data: Record<string, any>) => { out.push({ ...data, id: `${kind}:${id}`, kind, at: new Date(Date.UTC(YEAR, 0, 1) + ++n * 1000).toISOString() }); return `${kind}:${id}`; };
  const roll = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed % 1000) / 1000 * (b - a); };
  const of = <V,>(list: V[]) => list[Math.floor(roll(0, list.length - 0.001))];

  put('person', 'a', { name: 'Robin', color: '#1b7fa6' });
  put('person', 'b', { name: 'Sam', color: '#ffd23f' });

  /* goals: flags on the way up */
  const goal = (id: string, d: Record<string, any>) => put('goal', id, { status: 'active', type: 'once', owner: 'both', ...d });
  const planted = (day: string) => ({ status: 'planted', plantedOn: day, done: day });
  goal('cushion', { title: 'A safety cushion of 6,000', sphere: 'money', type: 'number', main: true, month: 11, follows: 'jar:cushion', reward: 'A whole Sunday without phones' });
  goal('ten', { title: 'Run 10 km without stopping', sphere: 'health', type: 'number', owner: 'a', main: true, month: 8, start: 0, current: 7, target: 10, unit: 'km', reward: 'Sam makes pancakes' });
  goal('piano', { title: 'Play three songs on the piano', sphere: 'growth', type: 'number', owner: 'b', main: true, month: 10, start: 0, current: 1, target: 3, unit: 'songs', reward: 'A concert in the living room' });
  goal('alps', { title: 'Two weeks in the mountains', sphere: 'travel', type: 'steps', month: 7, cost: 180000, reward: 'Breakfast above the clouds' });
  goal('dance', { title: 'Dance every Thursday', sphere: 'us', type: 'habit', month: 9, weeks: 36, marks: Object.fromEntries(Array.from({ length: weekNo(weekOf(now)) - 1 }, (_, i) => i + 1).filter((w) => w > 3 && w % 6).map((w) => [w, 1])) });
  goal('card', { title: 'Close the credit card', sphere: 'money', type: 'number', month: 9, follows: 'debt:card', reward: 'Cut it in two, slowly' });
  goal('balcony', { title: 'Grow tomatoes on the balcony', sphere: 'home', type: 'steps', month: 6 });
  goal('site', { title: 'Put the portfolio online', sphere: 'work', owner: 'a', month: 5 });
  goal('books', { title: 'Read 12 books', sphere: 'growth', type: 'number', owner: 'b', month: 11, start: 0, current: 6, target: 12, unit: 'books' });
  goal('passports', { title: 'Renew both passports', sphere: 'papers', month: 2, ...planted(y('03-09')) });
  goal('snow', { title: 'See snow together', sphere: 'travel', month: 1, ...planted(y('02-14')) });
  goal('dentist', { title: 'Stop hiding from the dentist', sphere: 'health', owner: 'b', month: 3, ...planted(y('04-20')) });
  const steps = (goal: string, list: [string, string, ('a' | 'b')?][]) => list.forEach(([title, date, who], i) => put('step', `${goal}-${i}`, { goal: `goal:${goal}`, title, date: y(date), who, order: i + 1, ...(y(date) <= now ? { done: y(date) } : {}) }));
  steps('alps', [['Agree on the dates', '03-14'], ['Book the hut', '04-18', 'a'], ['Buy proper boots', '05-22', 'b'], ['Plan the route', '06-27', 'a'], ['Pack and go', '08-07']]);
  steps('balcony', [['Find the big pots', '03-28', 'b'], ['Plant the seeds', '04-11'], ['Water them, really', '06-30', 'a'], ['Eat the first one', '07-25']]);
  put('note', 'alps', { on: 'goal:alps', text: 'The upper hut has no shower. Sam says this is fine. Sam will not say this in August.' });

  /* tasks and papers */
  const w = weekOf(now), task = (id: string, title: string, d: Record<string, any> = {}) => put('task', id, { title, ...d });
  task('boots', 'Break in the new boots', { who: 'b', week: w, goal: 'goal:alps', done: plus(w, 1) });
  task('route', 'Compare the two routes', { who: 'a', week: w, goal: 'goal:alps' });
  task('run', 'Run 7 km on Saturday', { who: 'a', week: w, goal: 'goal:ten' });
  task('song', 'Learn the left hand of song two', { who: 'b', week: w, goal: 'goal:piano' });
  task('water', 'Water the tomatoes', { who: 'a', week: w, goal: 'goal:balcony', done: plus(w, 1) });
  task('insurance', 'Send the insurance form', { who: 'b', week: w });
  task('bike', 'Fix the squeaking bike', { who: 'a', moves: 2 });
  task('shelf', 'Hang the shelf that has leaned on the wall since May', { who: 'b', moves: 4 });
  task('grandma', 'Call grandma for the soup recipe', { who: 'a' });
  put('paper', 'car', { title: 'Car insurance', type: 'car', who: 'a', runsOut: y('07-20'), remind: 2, where: 'Blue folder' });
  put('paper', 'lease', { title: 'Lease of the flat', type: 'home', runsOut: `${YEAR + 1}-02-28`, remind: 3, where: 'Blue folder' });
  put('paper', 'passa', { title: 'Robin’s passport', type: 'id', who: 'a', runsOut: `${YEAR + 10}-03-08`, remind: 6 });
  put('paper', 'passb', { title: 'Sam’s passport', type: 'id', who: 'b', runsOut: `${YEAR + 10}-03-08`, remind: 6 });

  /* money */
  const from = y('01-01'), from1 = ymOf(0);
  put('account', 'a', { title: 'Robin’s card', who: 'a', opening: 64000, from });
  put('account', 'b', { title: 'Sam’s card', who: 'b', opening: 41000, from });
  const regular: [string, string, 'in' | 'out', number, string, 'a' | 'b', number][] = [
    ['pay-a', 'Salary, Robin', 'in', 212000, 'cat:salary', 'a', 2], ['pay-b', 'Salary, Sam', 'in', 174000, 'cat:salary', 'b', 25],
    ['rent', 'Rent', 'out', 98000, 'cat:rent', 'a', 3], ['power', 'Power and water', 'out', 13600, 'cat:bills', 'b', 8], ['net', 'Internet and phones', 'out', 5500, 'cat:bills', 'a', 12],
    ['subs', 'Music and films', 'out', 2300, 'cat:bills', 'b', 14], ['gym', 'Climbing gym', 'out', 6200, 'cat:health', 'a', 5], ['piano', 'Piano lessons', 'out', 9000, 'cat:learning', 'b', 10],
  ];
  for (const [id, title, dir, amount, cat, who, day] of regular) put('recur', id, { title, dir, amount, cat, who, day, from: from1 });
  put('cat', 'groceries', { budget: 52000 }); put('cat', 'eating', { budget: 18000 }); put('cat', 'transport', { budget: 11000 }); put('cat', 'rest', { budget: 16000 });
  put('cat', 'learning', { name: 'Learning', dir: 'out', group: 'life' });
  const debts: [string, string, number, number, number, number, number][] = [['card', 'Credit card', 340000, 24, 18000, 25000, 6], ['car', 'Car loan', 520000, 6.9, 21000, 0, 9], ['laptop', 'Laptop, in parts', 78000, 0, 13000, 0, 15]];
  for (const [id, title, b, apr, payment, extra, day] of debts) put('debt', id, { title, hist: [{ d: from, b }], apr, payment, ...(extra ? { extra } : {}), day, ...(id === 'laptop' ? { who: 'a' } : {}) });
  const jars: [string, string, number, number, number][] = [['cushion', 'Safety cushion', 120000, 600000, 38000], ['alps', 'Two weeks in the mountains', 30000, 180000, 25000], ['piano', 'A real piano', 15000, 90000, 6000]];
  for (const [id, title, start, target, monthly] of jars) put('jar', id, { title, start, target, monthly, day: 27 });
  put('lent', 'mia', { title: 'Mia, for the concert', amount: 14000, date: inMonth(ymOf(k0), 25), who: 'b' });
  put('lent', 'deposit', { title: 'Rent deposit', amount: 196000, locked: true });

  const shops: Record<string, string[]> = {
    'cat:groceries': ['Green Market', 'Corner Bakery', 'Supermarket', 'Farm stand'], 'cat:eating': ['Noodle House', 'Pizza on Friday', 'Coffee to go', 'Brunch'],
    'cat:transport': ['Train', 'Petrol', 'City bikes'], 'cat:rest': ['Birthday present', 'Bookshop', 'Hardware store', 'Haircut', 'Cinema'],
  };
  const plan: [string, number, number, number][] = [['cat:groceries', 8, 3800, 8600], ['cat:eating', 5, 900, 5200], ['cat:transport', 4, 1200, 3900], ['cat:rest', 3, 1400, 7800]];
  let e = 0;
  const entry = (d: Record<string, any>) => { if (d.date <= now) put('entry', String(++e), { done: true, ...d }); };
  for (let i = 0; i <= k0; i++) {
    const m = ymOf(i);
    for (const [id, title, dir, amount, cat, who, day] of regular) entry({ title, dir, amount, cat, who, date: inMonth(m, day), plan: `recur:${id}@${m}`, recur: `recur:${id}` });
    for (const [id, title, , , payment, extra, day] of debts) if (id !== 'laptop' || i < 6) entry({ title, dir: 'out', amount: payment + extra, who: 'a', date: inMonth(m, day), plan: `debt:${id}@${m}`, debt: `debt:${id}` });
    for (const [id, title, , , monthly] of jars) entry({ title, dir: 'out', amount: monthly, who: 'b', date: inMonth(m, 27), plan: `jar:${id}@${m}`, jar: `jar:${id}` });
    for (const [cat, times, low, high] of plan) for (let j = 0; j < times; j++) entry({ title: of(shops[cat]), dir: 'out', amount: Math.round(roll(low, high)), cat, who: of(['a', 'b']), date: inMonth(m, 1 + Math.floor(((j + roll(0.1, 0.9)) / times) * lastDay(m))) });
  }
  entry({ title: 'Sold the old camera', dir: 'in', amount: 21000, cat: 'cat:extra', who: 'b', date: y('04-17') });
  entry({ title: 'Tax refund', dir: 'in', amount: 38600, cat: 'cat:extra', who: 'a', date: y('05-21') });

  /* wishes, rewards, Sundays */
  const wish = (id: string, title: string, price: number, cond: object, who?: string) => put('wish', id, { title, price, cond, who, since: y('05-02') });
  wish('tent', 'A tent that fits both of us', 24000, { t: 'jar', id: 'jar:alps' }); wish('shoes', 'Running shoes', 13000, { t: 'goal', id: 'goal:ten' }, 'a'); wish('lamp', 'Lamp for the reading corner', 6900, { t: 'days', n: 30 }, 'b');
  wish('coffee', 'Coffee grinder', 8900, { t: 'debt', id: 'debt:card' }, 'a'); wish('blanket', 'Picnic blanket', 3500, { t: 'goal', id: 'goal:snow' }); wish('synth', 'A tiny synthesizer', 19900, { t: 'goal', id: 'goal:piano' }, 'b');
  put('reward', '1', { text: 'A morning without an alarm', who: 'a', used: 3 }); put('reward', '2', { text: 'The long way home by bike', who: 'a' }); put('reward', '3', { text: 'A bath with a book and a locked door', who: 'b', used: 5 }); put('reward', '4', { text: 'Choosing the film, no vetoes', who: 'b', used: 1 });
  for (let i = 1; plus(weekOf(from), i * 7) < w; i++) { const m = plus(weekOf(from), i * 7); if (i % 7 !== 5) put('checkin', m, { done: plus(m, 6), a: { energy: Math.round(roll(5, 9)), good: 'We cooked together' }, b: { energy: Math.round(roll(4, 9)), good: 'A slow morning' } }); }
  return out;
}
