import type { MetadataRoute } from 'next';
import { DEMO } from '@/lib/env';

export const dynamic = 'force-static';
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', ...(DEMO ? { allow: '/' } : { disallow: '/' }) } };
}
