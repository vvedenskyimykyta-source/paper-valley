import { redirect } from 'next/navigation';
import { gate } from '@/lib/gate';
import { MISSING } from '@/lib/env';
import Hub from '@/screens/Hub';
import Setup from '@/screens/Setup';

export const dynamic = 'force-dynamic';

export default async function Page() {
  if (MISSING.length) return <Setup missing={MISSING} />;
  const g = await gate();
  if (!g.who) redirect(g.signedIn ? '/login?no=1' : '/login');
  return <Hub who={g.who} />;
}
