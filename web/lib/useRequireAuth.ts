'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, tokens } from './api';
import { getPrefs } from './prefs';

export function useRequireAuth() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  useEffect(() => {
    if (!getPrefs().accepted) return void router.replace('/onboarding');
    if (!tokens.get()) return void router.replace('/login');
    api('/me').then(setUser).catch(() => router.replace('/login'));
  }, [router]);
  return user;
}
