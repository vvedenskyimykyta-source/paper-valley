'use client';
import { useEffect, useRef } from 'react';
import { BASE } from '@/lib/env';
import { arrive } from '@/lib/browser';

export default function Arrive() {
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    arrive().catch(() => '/login?no=2').then((to) => location.replace(BASE + to));
  }, []);
  return <main className="wait"><img src={`${BASE}/cut/pair.webp`} alt="" /><p className="gl">Opening the door</p></main>;
}
