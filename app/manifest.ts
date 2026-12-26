import type { MetadataRoute } from 'next';
import { BASE, NAME } from '@/lib/env';

export const dynamic = 'force-static';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: NAME, short_name: NAME, start_url: `${BASE}/`, display: 'standalone',
    background_color: '#c4e6ee', theme_color: '#c4e6ee',
    icons: [{ src: `${BASE}/icon-512.png`, sizes: '512x512', type: 'image/png' }],
  };
}
