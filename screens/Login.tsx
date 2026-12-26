'use client';
import { GoogleLogo } from '@phosphor-icons/react';
import { useState } from 'react';
import { BASE, DEMO, NAME } from '@/lib/env';
import { goToGoogle } from '@/lib/browser';

const SAY = {
  open: ['Come in', 'Only two emails open this door.', 'Continue with Google'],
  closed: ['This valley is private', 'The email you used is not one of the two on the list. Nothing was saved or shown.', 'Use another email'],
  failed: ['Google did not answer', 'Nothing is wrong with your account. Try once more.', 'Try again'],
} as const;
export default function Login({ state }: { state: keyof typeof SAY }) {
  const [busy, setBusy] = useState(false);
  const [t, s, b] = SAY[state], dusk = state === 'closed';
  return (
    <main className={`login ${dusk ? 'dusk' : ''}`}>
      <picture><source media="(max-width:760px)" srcSet={`${BASE}/art/p11.webp`} /><img src={dusk ? `${BASE}/art/d11.webp` : `${BASE}/art/y11.webp`} alt="" /></picture>
      <div className="ltitle"><h1>{NAME}</h1>{!dusk && <p>One year for the two of you: goals, tasks and money in one place.</p>}</div>
      <div className="sheet door"><h3>{t}</h3><p className="mu">{s}</p><button className="btn" disabled={busy} onClick={() => { if (DEMO) return location.assign(`${BASE}/`); setBusy(true); void goToGoogle(state === 'closed'); }}>{state !== 'closed' && <GoogleLogo size={21} weight="bold" />}{busy ? 'Opening Google' : b}</button></div>
    </main>
  );
}
