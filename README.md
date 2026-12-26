# Paper Valley

**One year for two people: goals, tasks and money in one paper landscape that you can walk through.**

[Try the demo](https://vvedenskyimykyta-source.github.io/paper-valley/) · [Make your own](docs/SETUP.md) · [What is inside](docs/DATA.md)

![The year: a paper valley with goals as flags on the path to the summit](docs/img/year.webp)

Most family planners look like a tax form. This one is a place. In January the valley is white paper. Every month you live through gets its colour, your goals stand on the path as flags, and two small people climb one step after every Sunday you sit down together.

![The valley gets its colours from January to December](docs/img/seasons.webp)

It is made for exactly two people. Two emails open the door, and the database itself refuses everyone else.

## What it does

### Goals are flags on a hill
One main goal for both of you, one for each, and as many others as you like. A goal can move by steps, by weeks, by a number, or follow a jar or a debt, so nothing is typed twice. When it is reached you plant the flag and collect a reward. Rewards are free on purpose: a morning without an alarm, the choice of film with no vetoes.

![One goal with its own mountain, steps and reward](docs/img/goal.webp)

### Three things a week, each
Not a day planner. Each of you picks three things that can be finished by Sunday. A task that has been moved twice has to answer a question: do it, make it smaller, or let it go. Passports, leases and insurance sit next to it and speak up before they run out.

![The week of two people and the papers that run out next](docs/img/tasks.webp)

### Money that tells the truth
* **Plan and fact.** Regular payments wait for one tap, then the plan becomes a fact.
* **Budget health out of 100.** Six trees, six measures. A tree grows when its number does. Tap a suggestion and see what it would do to the score before you change anything.
* **A forecast that never spends money you do not have.** A closed debt hands its payment to the dearest one that is left.
* **What if.** Drag the income, the cost of life or the extra for debts, and the year above redraws.
* **Profit and loss,** with a bridge that explains why it differs from the month.
* **Statements as CSV,** read in your browser and never uploaded. It finds the columns by itself, skips what you already have and remembers your answers.

![The month with the budget health orchard](docs/img/money.webp)

### Savings are boats, debts are the deep water
Every jar is a boat on its way to the harbour. Below the surface are the debts, in any currency, and the money that others owe you.

![Boats sailing to the harbour above the debts](docs/img/debts.webp)

### And the rest
* **Sunday check-in.** Ten minutes, three questions, both walk one step up.
* **Wishlist on a clothesline.** A wish waits for its condition: thirty days, a planted flag, a full jar.
* **Everything is editable where it stands.** Click any title, number or even the menu and write your own words. Every change can be undone.
* **Both see it at once.** Live updates between your phones and laptops, installable on the home screen.
* **It is yours.** One click downloads everything as an Excel file.

![Four phone screens](docs/img/phone.webp)

## Look around in one minute

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/vvedenskyimykyta-source/paper-valley.git
cd paper-valley
npm install
npm run demo
```

Open http://localhost:3000. Robin and Sam live there. They do not exist, and what you change stays in your browser.

## Make it yours

About fifteen minutes, and the free plans of Supabase and Vercel are enough for two people.

1. `npm run setup` asks for your two emails and writes one SQL file.
2. Paste it into a new Supabase project.
3. Make a Google sign-in id.
4. Put it online.

**[docs/SETUP.md](docs/SETUP.md)** has every click. If you work with a coding agent, give it the repository and say "set this up for us": [AGENTS.md](AGENTS.md) tells it what to do and what only you can do.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fvvedenskyimykyta-source%2Fpaper-valley&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_KEY,NEXT_PUBLIC_GOOGLE_CLIENT_ID,NEXT_PUBLIC_NAME,NEXT_PUBLIC_YEAR,NEXT_PUBLIC_CURRENCY&envDescription=Where%20each%20value%20comes%20from&envLink=https%3A%2F%2Fgithub.com%2Fvvedenskyimykyta-source%2Fpaper-valley%2Fblob%2Fmain%2Fdocs%2FSETUP.md)

## Who can get in

The lock is in the database, not in the interface.

* A login for an email that is not on your list is never created.
* Even with a session, every read, write and photo asks the database who you are. It answers only for the two listed emails, and only when Google confirmed them.
* The list cannot be read or changed from the app.
* Photos are in a private bucket and open through links that expire.
* Every change is kept with its author, and a copy of everything is made each week.

[`supabase/test.sql`](supabase/test.sql) tries to break in as a stranger and has to fail. It runs on every push.

It is still a hobby project without a security audit. Read the code before you trust it with your life.

## Under the hood

[Next.js](https://nextjs.org) and React, [Supabase](https://supabase.com) for the database, login and live updates, plain CSS, no UI kit. Everything is one table of items, which is why new kinds of things are cheap to add. All sums are whole cents. The landscape is paper that was cut, lit and photographed in three.js, then saved as pictures, so your phone does no 3D.

| Command | What it does |
| --- | --- |
| `npm run demo` | the app with invented people, no database |
| `npm run setup` | asks a few questions and writes your settings |
| `npm run dev` | your hub on your computer |
| `npm test` | the money, dates and statements |
| `npm run build:demo` | the demo as static files in `out` |

## Good to know

* One hub holds one year and two people.
* The interface is in English. Any word can be renamed inside the app.
* It counts money, it does not advise on it.

## License

[MIT](LICENSE), pictures included. The fonts are Gloock and Instrument Sans (SIL Open Font License), the icons are Phosphor (MIT).
