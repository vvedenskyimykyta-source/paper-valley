import { redirect } from 'next/navigation';
import { DEMO, MISSING } from '@/lib/env';
import { gate } from '@/lib/gate';
import Login from '@/screens/Login';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ no?: string }> }) {
  const { no } = await searchParams;
  if (MISSING.length) redirect('/');
  if (!DEMO && (await gate()).who) redirect('/');
  return <Login state={no === '1' ? 'closed' : no === '2' ? 'failed' : 'open'} />;
}
