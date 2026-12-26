import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { DEMO, SB_KEY, SB_URL } from './env';

export type Who = 'a' | 'b';
export type Gate = { who: Who } | { who: null; signedIn: boolean };

/** Asks the database who is here. The database answers only for the two listed people. */
export async function gate(): Promise<Gate> {
  if (DEMO) return { who: 'a' };
  const jar = await cookies();
  const db = createServerClient(SB_URL, SB_KEY, { cookies: { getAll: () => jar.getAll(), setAll: () => {} } });
  const { data: { user } } = await db.auth.getUser();
  if (!user) return { who: null, signedIn: false };
  const { data } = await db.rpc('whoami');
  return data === 'a' || data === 'b' ? { who: data } : { who: null, signedIn: true };
}
