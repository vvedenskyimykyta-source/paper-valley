import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ahead, balance, cents, correct, curve, lentLeft, eur, interest, month, owed, perEuro, planned, profit, saved } from '../lib/money.ts';
import { advice, health, vitals } from '../lib/health.ts';
import { columns, day, read, stem, table } from '../lib/csv.ts';
import { weekName, weekNo, weekOf, WEEKS, today } from '../lib/time.ts';

const db: Record<string, any>[] = [
  { id: 'acc:1', kind: 'account', who: 'a', opening: 100000, from: '2027-01-01' },
  { id: 'acc:2', kind: 'account', who: 'b', opening: 50000, from: '2027-01-01' },
  { id: 'r:sal', kind: 'recur', title: 'Salary', amount: 200000, dir: 'in', cat: 'cat:salary', who: 'a', day: 26, from: '2027-01' },
  { id: 'r:rent', kind: 'recur', title: 'Rent', amount: 80000, dir: 'out', cat: 'cat:rent', who: 'a', day: 1, from: '2027-01' },
  { id: 'r:ins', kind: 'recur', title: 'Insurance', amount: 9000, dir: 'out', cat: 'cat:bills', who: 'a', day: 3, from: '2027-02', every: 3 },
  { id: 'cat:groceries', kind: 'cat', budget: 40000 },
  { id: 'debt:1', kind: 'debt', title: 'Card', hist: [{ d: '2027-01-01', b: 120000 }], apr: 24, payment: 30000, day: 5, who: 'a' },
  { id: 'jar:1', kind: 'jar', title: 'Trip', target: 30000, monthly: 10000, who: 'b', day: 28 },
  { id: 'e:1', kind: 'entry', done: true, date: '2027-01-01', amount: 80000, dir: 'out', cat: 'cat:rent', who: 'a', plan: 'r:rent@2027-01' },
  { id: 'e:2', kind: 'entry', done: true, date: '2027-01-04', amount: 5000, dir: 'out', cat: 'cat:groceries', who: 'b' },
  { id: 'e:3', kind: 'entry', done: true, date: '2027-01-05', amount: 30000, dir: 'out', debt: 'debt:1', who: 'a', plan: 'debt:1@2027-01' },
];
const src = (k: string) => db.filter((x) => x.kind === k) as any[];
const now = '2027-01-10';
const E = src('entry');

test('balances follow the entries of each person', () => {
  const acc = src('account');
  assert.equal(balance(acc[0], acc, E, now), 100000 - 80000 - 30000);
  assert.equal(balance(acc[1], acc, E, now), 45000);
});
test('confirmed plans disappear, the others stay', () => {
  assert.deepEqual(planned(src, '2027-01').map((p) => p.title), ['Salary', 'Trip']);
  assert.ok(planned(src, '2027-02').some((p) => p.title === 'Insurance'));
  assert.ok(!planned(src, '2027-03').some((p) => p.title === 'Insurance'));
  assert.ok(planned(src, '2027-05').some((p) => p.title === 'Insurance'));
});
test('the month adds up', () => {
  const m = month(src, '2027-01', now);
  assert.equal(m.inAll, 200000);
  assert.equal(m.outAll, 80000 + 40000 + 30000 + 10000);
  assert.equal(m.free, 40000);
  assert.equal(m.outFact, 115000);
});
test('the curve ends where the month ends', () => {
  const c = curve(src, '2027-01', now), m = month(src, '2027-01', now);
  assert.equal(c.days.length, 31);
  assert.ok(Math.abs(c.days[30] - (150000 + m.free)) <= 2);
  assert.equal(c.low, 24);
});
test('interest is a cost, paying back is not', () => {
  const d = src('debt')[0];
  assert.equal(owed(d, E, '2027-01-10'), 90000);
  assert.equal(owed(d, E, '2027-01-31'), 91800);
  assert.equal(interest(d, E, '2027-01'), 1800);
  const p = profit(src, undefined, now);
  assert.equal(p.cost[0], 80000 + 40000 + 1800);
  assert.equal(p.stayed[0], 200000 - 121800);
});
test('the year closes the debt and more money closes it sooner', () => {
  const a = ahead(src, {}, now), b = ahead(src, { extra: 60000 }, now);
  assert.equal(a.closed, '2027-05');
  assert.equal(b.closed, '2027-03'); // January is already paid, the extra starts in February
  assert.equal(a.points.length, 13);
  assert.equal(a.jarsFull['jar:1'], '2027-03');
  assert.equal(saved(src('jar')[0], E), 0);
});
test('sums are read the way people write them', () => {
  for (const [s, v] of [['1.234,56', 123456], ['1,234.56', 123456], ['-45', -4500], ['€ 1 200', 120000], ['12,5', 1250], ['1.200', 120000], ['abc', null]] as const) assert.equal(cents(s), v);
  assert.equal(eur(-123456), '-€1,235');
  assert.equal(eur(1250, true), '€12.50');
});
test('weeks', () => {
  assert.equal(weekName(weekOf('2027-01-01')), '1 to 3 January');
  assert.equal(weekNo(weekOf('2027-01-05')), 2);
  assert.equal(weekName('2027-07-26'), '26 July to 1 August');
  assert.ok(WEEKS === 53);
  assert.ok(today() >= '2027-01-01');
});
test('statements', () => {
  const card = `Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance
CARD_PAYMENT,Current,2027-01-03 10:00:00,2027-01-04 11:00:00,"Corner shop, 22",-50.00,0.00,EUR,COMPLETED,100
CARD_PAYMENT,Current,2027-01-06 10:00:00,2027-01-06 11:00:00,Netflix,-12.99,0.00,EUR,COMPLETED,87
CARD_PAYMENT,Current,2027-01-06 10:00:00,2027-01-06 11:00:00,Refused shop,-1.99,0.00,EUR,REVERTED,87
TOPUP,Current,2027-01-26 10:00:00,2027-01-26 11:00:00,ACME PAYROLL,2000.00,0.00,EUR,COMPLETED,2087`;
  const r = read(card, { who: 'b', entries: E, rules: [{ match: 'netflix', cat: 'cat:bills' }] as any[], plans: planned(src, '2027-01') })!;
  assert.equal(r.found.length, 3);
  assert.equal(r.found.find((f) => f.text.startsWith('Corner'))!.dup, true);
  assert.equal(r.found.find((f) => f.text === 'Netflix')!.cat, 'cat:bills');
  assert.equal(r.found.find((f) => f.dir === 'in')!.plan, 'r:sal@2027-01');
  const again = read(card, { who: 'b', entries: r.found.map((f) => ({ ...f, id: f.hash, done: true, who: 'b' })) as any[], rules: [], plans: [] })!;
  assert.ok(again.found.every((f) => f.dup));
  const local = `Data operacji;Opis;Kwota;Waluta
05.01.2027;Coffee;-40,00;PLN`;
  const u = read(local, { who: 'a', fx: 4, entries: [], rules: [], plans: [] })!;
  assert.deepEqual([u.found[0].date, u.found[0].amount, u.cur], ['2027-01-05', 1000, 'PLN']);
  const es = `Fecha;Concepto;Importe\n04/01/2027;TRANSFER;-1.060,50`;
  assert.equal(read(es, { who: 'a', entries: [], rules: [], plans: [] })!.found[0].amount, 106050);
  assert.equal(columns(table('a,b\n1,2')), null);
  assert.equal(day('13/01/2027'), '2027-01-13');
  assert.equal(stem('GREEN MARKET 0231 LISBON*88'), 'green market');
});

test('a rate typed the other way round is turned over', () => {
  assert.equal(perEuro(24.5, 'CZK'), 24.5);
  assert.equal(perEuro(0.0408, 'CZK'), 24.5098);
  assert.equal(perEuro(0.87, 'GBP'), 0.87);
  assert.equal(perEuro(0, 'CZK'), null);
});

/* A home with one payment that is too big for its month, a loan to a friend and a deposit. */
const home = (more: Record<string, any>[] = []) => {
  const list: Record<string, any>[] = [
    { id: 'acc:1', kind: 'account', who: 'a', opening: 40000, from: '2027-01-01' },
    { id: 'r:sal', kind: 'recur', title: 'Salary', amount: 300000, dir: 'in', cat: 'cat:salary', who: 'a', day: 10, from: '2027-01' },
    { id: 'r:rent', kind: 'recur', title: 'Rent', amount: 100000, dir: 'out', cat: 'cat:rent', who: 'a', day: 27, from: '2027-01' },
    { id: 'cat:groceries', kind: 'cat', budget: 100000 },
    { id: 'debt:big', kind: 'debt', title: 'Card', hist: [{ d: '2027-01-01', b: 200000 }], apr: 0, payment: 200000, day: 1 },
    { id: 'debt:dear', kind: 'debt', title: 'Dear', hist: [{ d: '2027-01-01', b: 300000 }], apr: 50, payment: 20000, day: 1 },
    { id: 'jar:1', kind: 'jar', title: 'Cushion', target: 500000, monthly: 5000 },
    { id: 'lent:1', kind: 'lent', title: 'Friend', amount: 10000, date: '2027-03-15' },
    { id: 'lent:2', kind: 'lent', title: 'Deposit', amount: 210000 },
    ...more,
  ];
  return (k: string) => list.filter((x) => x.kind === k) as any[];
};
const jan = '2027-01-01';
test('money that is not there is never spent', () => {
  const h = home(), a = ahead(h, {}, jan);
  assert.equal(a.short['2027-01'], 200000 + 20000 + 5000 - 140000);
  assert.ok(Object.values(a.cash).every((c) => c >= 0));
  assert.equal(a.pays['2027-01']['debt:dear'], 20000);
  assert.equal(a.pays['2027-01']['debt:big'], 120000);
  assert.equal(a.byDebt['debt:big'], '2027-02');
  // the one big payment is not handed on every month after that
  assert.equal(a.handed['debt:dear'], undefined);
  assert.ok((a.pays['2027-04']['debt:dear'] ?? 0) <= 20000);
  assert.equal(a.points[0].now, true);
  assert.equal(a.points[0].debt, 500000);
});
test('months ahead agree with the forecast', () => {
  const h = home(), a = ahead(h, {}, jan);
  for (const m of ['2027-02', '2027-03', '2027-07']) {
    const c = curve(h, m, jan), mo = month(h, m, jan);
    assert.ok(Math.abs(c.days[c.days.length - 1] - a.cash[m]) <= 3, m);
    assert.equal(mo.rows.find((r) => r.id === 'debts')?.plan ?? 0, ['debt:big', 'debt:dear'].reduce((s, d) => s + (a.pays[m][d] ?? 0), 0));
  }
});
test('money lent comes back into the budget, but is not earned', () => {
  const h = home();
  assert.equal(month(h, '2027-03', jan).ins.find((r) => r.id === 'lent')!.plan, 10000);
  assert.equal(month(h, '2027-02', jan).ins.some((r) => r.id === 'lent'), false);
  const back = home([{ id: 'e:1', kind: 'entry', done: true, date: jan, amount: 4000, dir: 'in', lent: 'lent:1', who: 'a' }]);
  assert.equal(lentLeft(back('lent')[0], back('entry')), 6000);
  assert.equal(month(back, '2027-01', jan).inAll, 304000);
  assert.equal(profit(back, undefined, jan).earned[0], 300000);
  const bit = home([{ id: 'lent:3', kind: 'lent', title: 'Bits', amount: 25000, monthly: 10000 }]);
  assert.deepEqual(['2027-01', '2027-02', '2027-03', '2027-04'].map((m) => planned(bit, m, jan).find((p) => p.lent === 'lent:3')?.amount ?? 0), [10000, 10000, 5000, 0]);
});
test('a starting sum is not income, a later gap is counted once', () => {
  const acc = { id: 'x', who: 'a', opening: 0, from: jan } as any;
  assert.deepEqual(correct(acc, [acc], [], jan, 5000), { opening: 5000 });
  const e = [{ id: 'e', kind: 'entry', done: true, date: '2027-01-03', amount: 1000, dir: 'in', cat: 'cat:salary', who: 'a' }] as any[];
  assert.deepEqual(correct(acc, [acc], e, '2027-01-05', 700), { gap: -300 });
  assert.equal(correct(acc, [acc], e, '2027-01-05', 1000), null);
  const h = home([{ id: 'g1', kind: 'entry', done: true, date: jan, amount: 900, dir: 'in', cat: 'cat:gap' }, { id: 'g2', kind: 'entry', done: true, date: jan, amount: 400, dir: 'out', cat: 'cat:gap' }]);
  const m = month(h, '2027-01', jan), p = profit(h, undefined, jan);
  assert.equal(m.ins.find((r) => r.id === 'cat:gap')!.fact, 500);
  assert.equal(m.rows.some((r) => r.id === 'cat:gap'), false);
  assert.equal(p.earned[0], 300500);
});
test('a refund and a line without a category are counted once', () => {
  const h = home([{ id: 'e1', kind: 'entry', done: true, date: jan, amount: 5000, dir: 'out', cat: 'cat:groceries' }, { id: 'e2', kind: 'entry', done: true, date: jan, amount: 2000, dir: 'in', cat: 'cat:groceries' }, { id: 'e3', kind: 'entry', done: true, date: jan, amount: 700, dir: 'out' }]);
  const m = month(h, '2027-01', jan);
  assert.equal(m.inFact, 0);
  assert.equal(m.outFact, 3700);
  assert.equal(m.inFact - m.outFact, -3700);
});
test('the health of the budget', () => {
  const good = health({ income: 100000, rent: 20000, costs: 40000, due: 0, aside: 240000, debt: 0 })!;
  assert.equal(good.score, 100);
  assert.equal(health({ income: 0, rent: 0, costs: 0, due: 0, aside: 0, debt: 0 }), null);
  const h = home(), v = vitals(h, '2027-01', jan);
  assert.deepEqual(v, { income: 300000, rent: 100000, costs: 200000, due: 220000, aside: 0, debt: 500000 });
  const was = health(v)!.score, tips = advice(h, '2027-01', v, jan);
  assert.equal(tips[0].id, 'short');
  assert.deepEqual(tips[0].pay, { debt: 'debt:big', sum: 120000 });
  for (const t of tips) if (t.fix) assert.ok(health(t.fix(v))!.score >= was, t.id);
});

test('what if starts from the budget and follows it', () => {
  const change = (id: string, p: Record<string, any>, more: Record<string, any>[] = []) => { const h = home(more); return (k: string) => h(k).map((x) => (x.id === id ? { ...x, ...p } : x)) as any[]; };
  const h = home(), a = ahead(h, {}, jan), end = (x: typeof a) => x.points.at(-1)!.set - x.points.at(-1)!.debt;
  assert.deepEqual([a.typical.income, a.typical.life, a.extraPlan], [300000, 100000, 0]);
  // untouched sliders are the plan itself
  assert.deepEqual(ahead(h, { income: 0, life: 0, extra: 0 }, jan), a);
  // a new salary, limit or extra in the budget moves the base and the year
  const pay = change('r:sal', { amount: 350000 }), eat = change('cat:groceries', { budget: 80000 }), own = change('debt:dear', { extra: 30000 });
  assert.equal(ahead(pay, {}, jan).typical.income, 350000);
  assert.equal(ahead(eat, {}, jan).typical.life, 80000);
  assert.equal(ahead(own, {}, jan).extraPlan, 30000);
  assert.ok(end(ahead(pay, {}, jan)) > end(a));
  // trying +500 gives the same year as really earning 500 more, and the same for a smaller limit
  assert.deepEqual(ahead(h, { income: 50000 }, jan).points, ahead(pay, {}, jan).points);
  assert.deepEqual(ahead(h, { life: -20000 }, jan).points, ahead(eat, {}, jan).points);
  // a try stays a difference when the budget changes under it
  assert.equal(end(ahead(pay, { income: 0 }, jan)), end(ahead(h, { income: 50000 }, jan)));
  // taking the whole extra away is the plan without it
  assert.deepEqual(ahead(own, { extra: -30000 }, jan).points, a.points);
});
test('a one-off income of this month is not counted as a habit', () => {
  const h = home([{ id: 'e:gift', kind: 'entry', title: 'Gift', amount: 28000, dir: 'in', cat: 'cat:extra', who: 'a', date: jan, done: true }]), a = ahead(h, {}, jan);
  assert.equal(a.typical.income, 300000);
  assert.ok(ahead(h, { income: 2500 }, jan).points.at(-1)!.set >= a.points.at(-1)!.set);
});
