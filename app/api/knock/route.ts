import { createClient } from '@supabase/supabase-js';
import { DEMO, MISSING, SB_KEY, SB_URL } from '@/lib/env';

export const dynamic = 'force-dynamic';

/** Once a day, so that a free database does not fall asleep. Reads nothing. */
export async function GET() {
  if (DEMO || MISSING.length) return new Response(null, { status: 204 });
  const { error } = await createClient(SB_URL, SB_KEY, { auth: { persistSession: false } }).rpc('knock');
  return new Response(null, { status: error ? 502 : 204 });
}
