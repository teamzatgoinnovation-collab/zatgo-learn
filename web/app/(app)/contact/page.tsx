'use client';
import { useEffect, useState } from 'react';
import { api, post } from '@/lib/api';
import { useRequireAuth } from '@/lib/useRequireAuth';

export default function Contact() {
  const user = useRequireAuth();
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { if (user) setName(user.name ?? ''); }, [user]);
  if (!user) return <p className="muted">Loading…</p>;
  const send = async () => {
    setErr('');
    try { await post('/contact', { name: name.trim() || 'Learner', email: user.email, message: msg }); setSent(true); setMsg(''); }
    catch (e: any) { setErr(e.message); }
  };
  return (
    <div style={{ maxWidth: 560 }}>
      <h1>Contact us</h1>
      <p className="muted">Questions, feedback or a problem with a course? Send us a message and we'll reply to <b>{user.email}</b>.</p>
      <div className="white-card">
        <label className="lbl">Your name</label><input type="text" value={name} onChange={(e) => setName(e.target.value)} />
        <label className="lbl">Message</label><textarea rows={5} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="How can we help?" />
        {err && <div className="err">{err}</div>}
        {sent && <p style={{ color: '#0a7a3f', fontWeight: 700 }}>Thanks — your message was sent.</p>}
        <div style={{ height: 12 }} /><button className="btn pill" disabled={msg.trim().length < 3} onClick={send}>Send message</button>
      </div>
    </div>
  );
}
