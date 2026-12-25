'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { post, tokens, api } from '@/lib/api';
import { getPrefs } from '@/lib/prefs';
import AuthShell from '@/components/AuthShell';

declare global { interface Window { google?: any } }
const GID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export default function Login() {
  const r = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const gbtn = useRef<HTMLDivElement>(null);

  const finish = useCallback(async (t: any) => {
    tokens.set(t);
    const p = getPrefs();
    try { await api('/me', { method: 'PATCH', body: JSON.stringify({ courseLanguage: p.courseLang, acceptTerms: true }) }); } catch {}
    r.replace('/skills');
  }, [r]);

  useEffect(() => {
    if (!GID) return;
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => {
      window.google.accounts.id.initialize({
        client_id: GID,
        callback: (resp: any) => post('/auth/google', { idToken: resp.credential }).then(finish).catch((e) => setErr(e.message)),
      });
      if (gbtn.current) window.google.accounts.id.renderButton(gbtn.current, { theme: 'outline', size: 'large', width: 320, text: 'continue_with' });
    };
    document.body.appendChild(s);
  }, [finish]);

  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);

  const request = async () => {
    setErr(''); setBusy(true);
    try { await post('/auth/email/request-otp', { email }); setStep('code'); setWait(30); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };
  const verify = async () => {
    setErr(''); setBusy(true);
    try { await finish(await post('/auth/email/verify-otp', { email, code })); }
    catch (e: any) { setErr(e.message); setBusy(false); }
  };

  return (
    <AuthShell title="Join learners advancing their careers with us" subtitle="Verify your email to continue.">
      {step === 'email' ? (
        <>
          <input type="email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          {err && <div className="err">{err}</div>}
          <div style={{ height: 16 }} />
          <button className="btn pill" disabled={busy || !/^\S+@\S+\.\S+$/.test(email)} onClick={request}>{busy ? 'Sending…' : 'Continue'}</button>
          <p className="muted" style={{ textAlign: 'center', margin: '20px 0 12px' }}>or</p>
          <div style={{ display: 'grid', placeItems: 'center' }}>
            {GID ? <div ref={gbtn} /> : <button className="btn ghost" disabled>Continue with Google (set NEXT_PUBLIC_GOOGLE_CLIENT_ID)</button>}
          </div>
          <div className="row" style={{ marginTop: 24, opacity: .5 }}>
            <div className="chip" style={{ width: 70, cursor: 'default' }}>+91</div>
            <input type="text" disabled placeholder="Phone login — coming soon" />
          </div>
        </>
      ) : (
        <>
          <p>We sent a 6-digit code to <b>{email}</b></p>
          <input className="otp" inputMode="numeric" maxLength={6} placeholder="Enter OTP" value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus />
          {err && <div className="err">{err}</div>}
          <div className="grid2" style={{ margin: '16px 0' }}>
            <button className="btn ghost" onClick={() => { setStep('email'); setCode(''); setErr(''); }}>Edit email</button>
            <button className="btn ghost" disabled={wait > 0 || busy} onClick={request}>{wait > 0 ? `Resend in ${wait}s` : 'Resend OTP'}</button>
          </div>
          <button className="btn pill" disabled={code.length !== 6 || busy} onClick={verify}>{busy ? 'Verifying…' : 'Continue'}</button>
        </>
      )}
    </AuthShell>
  );
}
