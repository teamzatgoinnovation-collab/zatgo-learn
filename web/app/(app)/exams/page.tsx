'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/useRequireAuth';

function Illustration() {
  return (
    <svg width="150" height="150" viewBox="0 0 150 150" aria-hidden>
      <rect x="22" y="98" width="106" height="22" rx="6" fill="#0060b5" /><rect x="30" y="76" width="92" height="22" rx="6" fill="#4a9be8" />
      <rect x="52" y="14" width="46" height="64" rx="10" fill="#f2b632" /><rect x="52" y="14" width="46" height="16" rx="8" fill="#e5484d" />
      <circle cx="66" cy="46" r="3.5" fill="#1b1b1f" /><circle cx="84" cy="46" r="3.5" fill="#1b1b1f" /><path d="M67 58q8 7 16 0" stroke="#1b1b1f" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function Exams() {
  const user = useRequireAuth();
  const [exams, setExams] = useState<any[] | null>(null);
  const [all, setAll] = useState(false);
  useEffect(() => { if (user) api('/exams').then(setExams); }, [user]);
  if (!user) return <p className="muted">Loading…</p>;
  return (
    <>
      <div className="top"><div className="logo">Z</div>Exams</div>
      <div className="promo">
        <div><h2>Prepare for competitive exams</h2><p>State PSCs, bank exams, GATE and more.</p></div>
        <button className="promo-btn" onClick={() => setAll(true)}>Explore now →</button>
      </div>
      {!all ? (
        <div className="empty">
          <Illustration />
          <h2 style={{ margin: '12px 0 4px' }}>Start your exam preparation</h2>
          <p className="muted" style={{ maxWidth: 280, margin: '0 auto 20px', lineHeight: 1.5 }}>Prepare for State PSCs, bank exams, GATE and more.</p>
          <button className="btn pill" style={{ maxWidth: 260, margin: '0 auto' }} onClick={() => setAll(true)}>Explore all exams</button>
        </div>
      ) : (
        <div className="exam-grid">
          {exams?.map((e) => <div key={e.id} className="item white"><span className="glyph">📘</span><div>{e.title}<div className="muted" style={{ fontSize: 14 }}>{e.category}</div></div></div>)}
          {exams?.length === 0 && <p className="muted">No exams yet.</p>}
        </div>
      )}
    </>
  );
}
