'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, post, tokens } from '@/lib/api';
import { useTheme } from '@/lib/prefs';
import { useRequireAuth } from '@/lib/useRequireAuth';

export default function More() {
  const user = useRequireAuth();
  const r = useRouter();
  const [dark, setDark] = useTheme();
  const [contact, setContact] = useState(false);
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState(false);
  if (!user) return <p className="muted">Loading…</p>;
  const logout = async () => {
    const t = tokens.get();
    if (t) await post('/auth/logout', { refreshToken: t.refreshToken }).catch(() => {});
    tokens.set(null); r.replace('/login');
  };
  const send = async () => { await post('/contact', { name: user.name ?? 'Learner', email: user.email, message: msg }); setSent(true); setMsg(''); };
  return (
    <>
      <div className="top"><div className="logo">Z</div>More</div>
      <div className="profile">
        <div className="row"><div className="avatar">{(user.name ?? user.email)[0].toUpperCase()}</div>
          <div><div style={{ fontSize: 24, fontWeight: 800 }}>{user.name ?? 'Learner'}</div><div className="muted" style={{ fontWeight: 600 }}>{user.email}</div></div></div>
      </div>
      <div style={{ display: 'grid', gap: 12 }}>
        <div className="grid2">
          <div className="item">⚙️ Settings</div>
          <div className="item" style={{ cursor: 'pointer' }} onClick={() => setContact(!contact)}>🎧 Contact us</div>
        </div>
        {contact && (
          <div className="item" style={{ display: 'block' }}>
            <textarea rows={4} placeholder="How can we help?" value={msg} onChange={(e) => setMsg(e.target.value)} />
            {sent && <p className="muted">Thanks — we'll get back to you.</p>}
            <div style={{ height: 8 }} /><button className="btn" disabled={!msg.trim()} onClick={send}>Send</button>
          </div>
        )}
        <Link href="/legal/privacy" className="item">🛡️ Legal policies</Link>
        <div className="item between"><span>🌙 Dark mode</span><div className={'switch' + (dark ? ' on' : '')} onClick={() => setDark(!dark)} role="switch" aria-checked={dark}><i /></div></div>
        <button className="btn ghost" onClick={logout}>Log out</button>
      </div>
      <p style={{ textAlign: 'center', fontWeight: 800, fontSize: 18, marginTop: 28 }}>App Version: 0.1.0</p>
      <div className="disc"><b style={{ color: 'var(--fg)' }}>Disclaimer</b><br />ZatGo Learn does not represent or is affiliated with any government entity.</div>
    </>
  );
}
