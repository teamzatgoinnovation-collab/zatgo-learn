'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { tokens } from '@/lib/api';
import { getPrefs } from '@/lib/prefs';

export default function Home() {
  const r = useRouter();
  useEffect(() => {
    r.replace(!getPrefs().accepted ? '/onboarding' : tokens.get() ? '/skills' : '/login');
  }, [r]);
  return null;
}
