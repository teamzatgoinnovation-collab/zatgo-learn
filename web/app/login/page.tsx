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
  const [phone, setPhone] = useState('');
  const [mode, setMode] = useState<'email' | 'phone'>('email');
  const [phoneOn, setPhoneOn] = useState(false);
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

  useEffect(() => { api('/auth/methods').then((m: any) => setPhoneOn(!!m?.phone)).catch(() => {}); }, []);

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
    try { await post(mode === 'phone' ? '/auth/phone/request-otp' : '/auth/email/request-otp', mode === 'phone' ? { phone } : { email }); setStep('code'); setWait(30); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };
  const verify = async () => {
    setErr(''); setBusy(true);
    try { await finish(await post(mode === 'phone' ? '/auth/phone/verify-otp' : '/auth/email/verify-otp', mode === 'phone' ? { phone, code } : { email, code })); }
    catch (e: any) { setErr(e.message); setBusy(false); }
  };

  return (
    <AuthShell title="Join learners advancing their careers with us" subtitle={mode === 'phone' ? 'Verify your mobile number to continue.' : 'Verify your email to continue.'}>
      {step === 'email' ? (
        <>
          {mode === 'email' ? (
            <input type="email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          ) : (
            <div className="row">
              <div className="chip" style={{ width: 70, cursor: 'default' }}>+91</div>
              <input type="tel" inputMode="numeric" maxLength={10} placeholder="10-digit mobile number" value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} autoFocus />
            </div>
          )}
          {err && <div className="err">{err}</div>}
          <div style={{ height: 16 }} />
          <button className="btn pill" disabled={busy || (mode === 'email' ? !/^\S+@\S+\.\S+$/.test(email) : !/^[6-9]\d{9}$/.test(phone))} onClick={request}>{busy ? 'Sending…' : 'Continue'}</button>
          <p className="muted" style={{ textAlign: 'center', margin: '20px 0 12px' }}>or</p>
          <div style={{ display: 'grid', placeItems: 'center' }}>
            {GID ? <div ref={gbtn} /> : <button className="btn ghost" disabled>Continue with Google (set NEXT_PUBLIC_GOOGLE_CLIENT_ID)</button>}
          </div>
          {phoneOn ? (
            <button className="btn ghost" style={{ marginTop: 16, width: '100%' }} onClick={() => { setMode(mode === 'email' ? 'phone' : 'email'); setErr(''); }}>
              {mode === 'email' ? 'Use mobile number instead' : 'Use email instead'}
            </button>
          ) : null}
        </>
      ) : (
        <>
          <p>We sent a 6-digit code to <b>{mode === 'phone' ? `+91 ${phone}` : email}</b></p>
          <input className="otp" inputMode="numeric" maxLength={6} placeholder="Enter OTP" value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus />
          {err && <div className="err">{err}</div>}
          <div className="grid2" style={{ margin: '16px 0' }}>
            <button className="btn ghost" onClick={() => { setStep('email'); setCode(''); setErr(''); }}>{mode === 'phone' ? 'Edit number' : 'Edit email'}</button>
            <button className="btn ghost" disabled={wait > 0 || busy} onClick={request}>{wait > 0 ? `Resend in ${wait}s` : 'Resend OTP'}</button>
          </div>
          <button className="btn pill" disabled={code.length !== 6 || busy} onClick={verify}>{busy ? 'Verifying…' : 'Continue'}</button>
        </>
      )}
    </AuthShell>
  );
}
