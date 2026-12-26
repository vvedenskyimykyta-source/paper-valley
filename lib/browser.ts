import { createBrowserClient } from '@supabase/ssr';
import { BASE, GOOGLE_ID, SB_KEY, SB_URL } from './env';

let client: ReturnType<typeof createBrowserClient> | null = null;
export const db = () => (client ??= createBrowserClient(SB_URL, SB_KEY, { auth: { detectSessionInUrl: false } }));

const hex = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Sends the person to Google. Google sends back a signed note with their email, nothing else. */
export async function goToGoogle(choose = false) {
  const nonce = crypto.randomUUID() + crypto.randomUUID();
  const state = crypto.randomUUID();
  sessionStorage.setItem('hub-door', JSON.stringify({ nonce, state }));
  const q = new URLSearchParams({
    client_id: GOOGLE_ID, redirect_uri: `${location.origin}${BASE}/auth/google`, response_type: 'id_token',
    scope: 'openid email profile', nonce: await hex(nonce), state, ...(choose ? { prompt: 'select_account' } : {}),
  });
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${q}`);
}

/** Checks the note and opens the session. Returns where to go next. */
export async function arrive(): Promise<string> {
  const back = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', location.pathname);
  const kept = JSON.parse(sessionStorage.getItem('hub-door') ?? 'null') as { nonce: string; state: string } | null;
  sessionStorage.removeItem('hub-door');
  const token = back.get('id_token');
  if (!token || !kept || back.get('state') !== kept.state) return '/login?no=2';
  const { error } = await db().auth.signInWithIdToken({ provider: 'google', token, nonce: kept.nonce });
  if (error) return /saving new user|closed|not allowed|signups/i.test(error.message) ? '/login?no=1' : '/login?no=2';
  const { data } = await db().rpc('whoami');
  if (data === 'a' || data === 'b') return '/';
  await db().auth.signOut({ scope: 'local' });
  return '/login?no=1';
}

export async function leave() {
  await db().auth.signOut({ scope: 'local' });
  location.assign(`${BASE}/login`);
}
