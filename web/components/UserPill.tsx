'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, post, tokens } from '@/lib/api';
import { useTheme } from '@/lib/prefs';
import { IconChat, IconHeadset, IconLogout, IconMoon, IconShield } from './Icons';

/** "Hi, name" pill with the account dropdown (desktop header). */
export default function UserPill() {
  const r = useRouter();
  const [me, setMe] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useTheme();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (tokens.get()) api('/me').then(setMe).catch(() => {}); }, []);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const name = me?.name ?? me?.email?.split('@')[0] ?? 'Learner';
  const initial = (name[0] ?? 'L').toUpperCase();
  const logout = async () => {
    const t = tokens.get();
    if (t) await post('/auth/logout', { refreshToken: t.refreshToken }).catch(() => {});
    tokens.set(null); r.replace('/login');
  };
  return (
    <div className="upill-wrap" ref={box}>
      <Link href="/contact" className="icon-btn" aria-label="Contact us"><IconChat /><i className="dot" /></Link>
      <button className="upill" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}>
        Hi, {name}<span className="avatar-sm">{initial}</span>
      </button>
      {open && (
        <div className="umenu" role="menu">
          <div className="umenu-head">
            <div className="row"><span className="avatar-md">{initial}</span>
              <div><b>{name}</b><div className="muted" style={{ fontSize: 13 }}>{me?.email}</div></div></div>
            <Link href="/more" className="btn ghost slim" onClick={() => setOpen(false)}>View Profile</Link>
          </div>
          <Link href="/legal/privacy" className="umenu-item" onClick={() => setOpen(false)}><IconShield />Legal policies</Link>
          <Link href="/contact" className="umenu-item" onClick={() => setOpen(false)}><IconHeadset />Contact us</Link>
          <button className="umenu-item" onClick={() => setDark(!dark)}><IconMoon />{dark ? 'Light mode' : 'Dark mode'}</button>
          {['ADMIN', 'EDITOR', 'SUPPORT'].includes(me?.role) && <Link href="/admin" className="umenu-item" onClick={() => setOpen(false)}>🛠 Admin</Link>}
          <button className="umenu-item" onClick={logout}><IconLogout />Sign out</button>
        </div>
      )}
    </div>
  );
}
