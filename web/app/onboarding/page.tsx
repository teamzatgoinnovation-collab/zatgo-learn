'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { getPrefs, setPrefs } from '@/lib/prefs';
import AuthShell from '@/components/AuthShell';

export default function Onboarding() {
  const r = useRouter();
  const [langs, setLangs] = useState<any[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [english, setEnglish] = useState(true);
  const [ok, setOk] = useState(false);
  useEffect(() => { api('/languages').then(setLangs).catch(() => {}); const p = getPrefs(); setSel(p.courseLang); setEnglish(p.englishUI); }, []);
  const go = () => { setPrefs({ courseLang: sel, englishUI: english, accepted: true }); r.push('/login'); };
  return (
    <AuthShell title="Select your content language" subtitle="Learn courses in the language of your choice">
      <div className="lang-grid">
        {langs.map((l) => (
          <button key={l.code} className={'chip' + (sel === l.code ? ' on' : '')} onClick={() => setSel(l.code)}>
            <span className="glyph">{l.nativeName[0]}</span>{l.nativeName}
          </button>
        ))}
      </div>
      <label className="check-row"><input type="checkbox" checked={english} onChange={(e) => setEnglish(e.target.checked)} />Use English as App language</label>
      <label className="legal">
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        <span>I confirm I'm 18 or older and have read and agreed to the <a href="/legal/terms" style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'underline' }}>Terms of Service</a> and <a href="/legal/privacy" style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'underline' }}>Privacy Policy</a>.</span>
      </label>
      <button className="btn pill" disabled={!ok || !sel} onClick={go}>Continue</button>
    </AuthShell>
  );
}
