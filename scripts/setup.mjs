// Asks a few questions, then writes .env.local and one SQL file to paste into Supabase.
//   npm run setup
//   npm run setup -- --one=me@example.com --two=you@example.com --name="Our Year" --year=2027 --currency=EUR
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';

const root = resolve(import.meta.dirname, '..'), at = (f) => resolve(root, f);
const text = { type: 'string' };
const { values: given } = parseArgs({ options: { one: text, two: text, name: text, year: text, currency: text, url: text, key: text, google: text } });
const old = existsSync(at('.env.local')) ? Object.fromEntries(readFileSync(at('.env.local'), 'utf8').split('\n').filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^"|"$/g, '')])) : {};

// New secret keys say so in their name. Old ones are tokens with the role written inside.
const secret = (v) => /secret|service_role/i.test(v + Buffer.from(v.split('.')[1] ?? '', 'base64url'));
const EMAIL = /^[^\s@'"\\]+@[^\s@'"\\]+\.[^\s@'"\\]+$/;
const ASK = [
  ['one', 'Email of the first person, the one they use with Google', '', (v) => EMAIL.test(v) || 'That is not an email.'],
  ['two', 'Email of the second person', '', (v) => EMAIL.test(v) || 'That is not an email.'],
  ['name', 'Name of your hub', old.NEXT_PUBLIC_NAME || 'Paper Valley', (v) => !/["\n]/.test(v) || 'No quotes, please.'],
  ['year', 'Its year', old.NEXT_PUBLIC_YEAR || '2027', (v) => /^20\d\d$/.test(v) || 'Four digits, for example 2027.'],
  ['currency', 'Your currency, three letters', old.NEXT_PUBLIC_CURRENCY || 'EUR', (v) => /^[a-z]{3}$/i.test(v) || 'Three letters, for example EUR.'],
  ['url', 'Supabase project URL (Enter to fill in later)', old.NEXT_PUBLIC_SUPABASE_URL || '', (v) => !v || /^https:\/\/\S+$/.test(v) || 'It starts with https://'],
  ['key', 'Supabase publishable key (Enter to fill in later)', old.NEXT_PUBLIC_SUPABASE_KEY || '', (v) => !secret(v) || 'That is a secret key. Take the publishable one.'],
  ['google', 'Google client id (Enter to fill in later)', old.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '', (v) => !v || /\.apps\.googleusercontent\.com$/.test(v) || 'It ends with .apps.googleusercontent.com'],
];

const quiet = !!(given.one && given.two), a = {};
const io = quiet ? null : createInterface({ input: process.stdin, output: process.stdout });
for (const [id, question, usual, check] of ASK) {
  for (;;) {
    const v = (given[id] ?? (io ? await io.question(`${question}${usual ? ` [${usual}]` : ''}: `) : '')).trim() || usual;
    const ok = check(v);
    if (ok === true) { a[id] = v; break; }
    console.log(`  ${ok}`);
    if (given[id] !== undefined) process.exit(1);
  }
}
io?.close();
const one = a.one.toLowerCase(), two = a.two.toLowerCase();
if (one === two) { console.log('The two emails are the same. Each person needs their own.'); process.exit(1); }

const env = { ...old, NEXT_PUBLIC_SUPABASE_URL: a.url.replace(/\/+$/, ''), NEXT_PUBLIC_SUPABASE_KEY: a.key, NEXT_PUBLIC_GOOGLE_CLIENT_ID: a.google, NEXT_PUBLIC_NAME: a.name, NEXT_PUBLIC_YEAR: a.year, NEXT_PUBLIC_CURRENCY: a.currency.toUpperCase() };
writeFileSync(at('.env.local'), `${Object.entries(env).map(([k, v]) => `${k}=${/\s/.test(v) ? `"${v}"` : v}`).join('\n')}\n`);

const sql = (f) => readFileSync(at(`supabase/${f}`), 'utf8').trim();
writeFileSync(at('supabase/setup.local.sql'), `-- Paste all of this into the SQL editor of a new Supabase project and press Run, once.
begin;

${sql('schema.sql')}

${sql('platform.sql')}

-- The only two people who can come in.
insert into public.members (email, who) values ('${one}', 'a'), ('${two}', 'b');

commit;
`);
console.log(`
Written:
  .env.local                 your settings, git ignores it
  supabase/setup.local.sql   paste it into the Supabase SQL editor, git ignores it too

Next: docs/SETUP.md, step 2.`);
