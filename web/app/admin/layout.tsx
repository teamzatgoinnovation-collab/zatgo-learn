'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api, tokens } from '@/lib/api';

const nav = [['/admin', 'Courses'], ['/admin/categories', 'Categories'], ['/admin/shorts', 'Shorts'], ['/admin/exams', 'Exams']];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const r = useRouter();
  const p = usePathname();
  const [state, setState] = useState<'loading' | 'ok' | 'denied'>('loading');
  useEffect(() => {
    if (!tokens.get()) return void r.replace('/login');
    api('/me').then((u) => setState(u.role === 'ADMIN' ? 'ok' : 'denied')).catch(() => r.replace('/login'));
  }, [r]);
  if (state === 'loading') return <div className="wrap"><p className="muted">Loading…</p></div>;
  if (state === 'denied') return <div className="wrap"><h1>Admins only</h1><p className="muted">This account doesn't have admin access.</p><Link href="/skills" style={{ color: 'var(--primary)' }}>Back to app</Link></div>;
  return (
    <div className="adm">
      <aside>
        <div className="row" style={{ marginBottom: 20, padding: '0 8px' }}><div className="logo">Z</div><b>Admin</b></div>
        {nav.map(([href, label]) => <Link key={href} href={href} className={(href === '/admin' ? p === '/admin' || p.startsWith('/admin/courses') : p.startsWith(href)) ? 'on' : ''}>{label}</Link>)}
        <Link href="/skills" style={{ marginTop: 24, color: 'var(--muted)' }}>← Learner app</Link>
      </aside>
      <main>{children}</main>
    </div>
  );
}
