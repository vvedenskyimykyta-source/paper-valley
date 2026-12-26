# Paper Valley, notes for coding agents

A private hub for two people. Read `README.md` for what it is, `docs/DATA.md` for the data model.

## Setting it up for someone

Follow `docs/SETUP.md`. You can clone, install, run `npm run setup -- --one=EMAIL --two=EMAIL` and check with `npm run dev`. The person does the sign-ins, creates the Supabase and Google projects or approves you doing it, and never gives you a password or a secret key. Only publishable values are needed.

## Filling it with data

Write items the way `docs/DATA.md` describes, with `lib/sample.ts` as the example. Use stable ids, never overwrite an item whose `updated_by` is `a` or `b` without asking, and set `gone` instead of deleting.

## Rules

- Real names, emails, sums and keys never go into the repository. `.env.local` and `*.local.sql` are ignored, keep it so.
- The lock is in `supabase/schema.sql`. After touching it, run `supabase/test.sql`.
- Money is whole cents. Money logic lives in `lib/money.ts` and `lib/health.ts` and has tests.
- Every visible word goes through `L`, `T` or `W` from `ui/words.tsx`. The original text is the key.
- Before you finish: `npm run typecheck`, `npm test`, `npm run build:demo`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
