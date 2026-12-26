import type { Metadata, Viewport } from 'next';
import '@fontsource/gloock/400.css';
import '@fontsource-variable/instrument-sans';
import './hub.css';
import { BASE, DEMO, NAME, SITE } from '@/lib/env';

export const metadata: Metadata = {
  title: NAME,
  description: 'One year for the two of you: goals, tasks and money in one paper valley.',
  // a private hub hides from search engines, the demo does not have to
  robots: DEMO ? undefined : { index: false, follow: false },
  ...(DEMO && SITE ? { metadataBase: new URL(SITE), openGraph: { title: NAME, description: 'One year for the two of you: goals, tasks and money in one paper valley.', images: [`${BASE}/og.jpg`] }, twitter: { card: 'summary_large_image' } } : {}),
  appleWebApp: { capable: true, title: NAME, statusBarStyle: 'default' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#c4e6ee' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ ['--band' as string]: `url(${BASE}/art/band.webp)` }}>{children}</body>
    </html>
  );
}
