'use client';
import Link from 'next/link';

/** Desktop: marketing hero on the left + form panel on the right. Mobile: panel only. */
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="shell">
      <header className="shell-top">
        <Link href="/" className="brand"><span className="logo">Z</span>ZatGo Learn</Link>
      </header>
      <section className="hero">
        <div className="hero-copy">
          <h1>Learn new skills.<br />Land the job.</h1>
          <p>Video classes, exam preparation and short lessons in your own language — learn at your own pace, on web and mobile.</p>
          <div className="soon">📱 Android app available for testing</div>
        </div>
        <div className="mock" aria-hidden>
          <div className="mock-badge">100+ Video classes</div>
          <div className="mock-card">
            <div className="mock-video"><div className="play">▶</div><div className="mock-prog"><i /></div></div>
            <div className="mock-list">{[0, 1, 2, 3, 4].map((i) => <div key={i} className={'mock-item c' + (i % 3)}><b /><span /></div>)}</div>
          </div>
        </div>
      </section>
      <aside className="panel-side">
        <h2 className="panel-title">{title}</h2>
        {subtitle && <p className="panel-sub">{subtitle}</p>}
        {children}
      </aside>
    </div>
  );
}
