# What is inside

Everything is an item in one table, `public.items`:

| Column | |
| --- | --- |
| `id` | text, usually `kind:something` |
| `kind` | what it is, see below |
| `data` | its fields, as JSON |
| `gone` | removed, but still there for the undo |
| `created_at`, `updated_at`, `updated_by` | written by the database. `a` and `b` are the two people |

The app writes through `patch_item`, which changes only the fields that were touched, so two people can edit one card at once. Old versions go to `public.history`.

Sums are whole cents in your currency. Dates are `2027-06-16`, months are `2027-06`. In goals a month is a number, January is 0. `who` and `owner` are `a`, `b`, or empty for both of you. Goals write `both`.

| Kind | Fields |
| --- | --- |
| `person` | id `person:a` or `person:b`. `name`, `color` |
| `goal` | `title`, `sphere` (money, work, health, us, papers, home, travel, growth), `owner`, `main`, `month`, `type` (`once`, `steps`, `habit`, `number`), `start`, `current`, `target`, `unit`, `weeks`, `marks`, `follows` (id of a jar or a debt), `reward`, `cost`, `status` (`active`, `planted`) |
| `step` | `goal`, `title`, `date`, `who`, `order`, `done` (the date) |
| `task` | `title`, `who`, `week` (its Monday), `goal`, `paper`, `moves`, `done` (the date) |
| `paper` | `title`, `type`, `who`, `runsOut`, `remind` (months before), `where`, `note` |
| `account` | `title`, `who`, `opening`, `from`, `main` (used when an entry names no account) |
| `cat` | id `cat:groceries` and so on. `name`, `dir`, `group` (`bills`, `life`), `budget`, `hide` |
| `recur` | a regular payment or income. `title`, `amount`, `dir` (`in`, `out`), `cat`, `who`, `day`, `every` (months), `from`, `to` |
| `entry` | money that moved. `title`, `date`, `amount`, `dir`, `cat`, `who`, `acc`, `done`, and `plan`, `debt`, `jar` or `lent` when it belongs to one |
| `debt` | `title`, `hist` (`[{ d: date, b: balance }]`), `apr`, `payment`, `extra`, `day`, `cur`, `fx` (how much of `cur` is one of yours) |
| `jar` | `title`, `start`, `target`, `monthly`, `day`, `docked` |
| `lent` | what others owe you. `title`, `amount`, `date`, `monthly`, `locked` (a deposit) |
| `wish` | `title`, `price`, `link`, `who`, `since`, `cond` (`{ t: 'days', n }`, or `goal`, `jar`, `debt` with an `id`) |
| `reward`, `note`, `checkin`, `rule`, `label` | rewards, notes on goals, Sundays, what the statement reader learned, renamed words |

[`lib/sample.ts`](../lib/sample.ts) is a full example: the household of the demo.

## How the money is counted

* An account starts with `opening`. What you type over a balance later becomes one line, "Not written down", so the gap stays visible.
* Profit and loss counts what was earned and what it cost. Paying back a debt, filling a jar and lending are not costs. Interest is.
* The forecast goes month by month and never spends money that is not there. Order: bills and life, regular debt payments from the smallest, jars, extra payments, then what closed debts hand on to the dearest one.
* "What if" keeps the difference from your plan, so its base moves when the budget does.
* The score weighs six measures: rent 15, living costs 20, debt payments 15, cushion 20, debt size 15, what is left 15. The stops are in [`lib/health.ts`](../lib/health.ts).

## Where things are

```
app/        routes, one page for the whole hub, the login and the daily knock
screens/    what you see
ui/         small parts, the valley, words that can be renamed
lib/        money, health, dates, statements, the store
supabase/   tables, rules, and a test that tries to break in
scripts/    setup and the demo
public/     the paper: scenes in art, cut-outs in cut
```
