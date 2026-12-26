/** 1 keeps everything in this browser and never talks to a database. */
export const DEMO = process.env.NEXT_PUBLIC_DEMO === '1';
export const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? '';
export const GOOGLE_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
/** Nothing works before these three are filled in. The app then shows what is missing. */
export const MISSING = DEMO ? [] : [['NEXT_PUBLIC_SUPABASE_URL', SB_URL], ['NEXT_PUBLIC_SUPABASE_KEY', SB_KEY], ['NEXT_PUBLIC_GOOGLE_CLIENT_ID', GOOGLE_ID]].filter(([, v]) => !v).map(([k]) => k);
/** The name on the door. */
export const NAME = process.env.NEXT_PUBLIC_NAME || 'Paper Valley';
/** The year this hub is about. */
export const YEAR = Number(process.env.NEXT_PUBLIC_YEAR) || 2027;
/** The currency you live in, a three letter code. Debts may be in another one. */
export const CUR = (process.env.NEXT_PUBLIC_CURRENCY || 'EUR').toUpperCase();
/** Its sign. A sign made of letters gets a space, so that CHF 20 is not CHF20. */
export const SIGN = (() => { const s = new Intl.NumberFormat('en-US', { style: 'currency', currency: CUR, currencyDisplay: 'narrowSymbol' }).formatToParts(1).find((p) => p.type === 'currency')!.value; return /[a-z]$/i.test(s) ? `${s}\u00a0` : s; })();
/** Where the site lives when it is not the root of a domain, for example /paper-valley. */
export const BASE = process.env.NEXT_PUBLIC_BASE ?? '';
/** The full address of the demo, for the picture in a shared link. */
export const SITE = process.env.NEXT_PUBLIC_SITE ?? '';
/** Where the code lives, for the link in the demo. */
export const REPO = process.env.NEXT_PUBLIC_REPO ?? '';
/** The demo always happens on the same day, so that it always has a story to show. */
export const DAY = DEMO ? process.env.NEXT_PUBLIC_DEMO_DAY || `${YEAR}-06-16` : '';
