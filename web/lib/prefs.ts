'use client';
import { useEffect, useState } from 'react';

export type Prefs = { courseLang: string | null; englishUI: boolean; accepted: boolean };
const KEY = 'zl_prefs';
export const getPrefs = (): Prefs =>
  typeof window === 'undefined' ? { courseLang: null, englishUI: true, accepted: false }
    : JSON.parse(localStorage.getItem(KEY) ?? '{"courseLang":null,"englishUI":true,"accepted":false}');
export const setPrefs = (p: Partial<Prefs>) => localStorage.setItem(KEY, JSON.stringify({ ...getPrefs(), ...p }));

export function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(localStorage.getItem('zl_theme') === 'dark'); }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('zl_theme', dark ? 'dark' : 'light');
  }, [dark]);
  return [dark, setDark] as const;
}
