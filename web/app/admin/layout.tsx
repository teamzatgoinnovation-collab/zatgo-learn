'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api, tokens } from '@/lib/api';

// [href, label, permission needed]
const nav: [string, string, string][] = [
  ['/admin', 'Courses', 'content'], ['/admin/categories', 'Categories', 'content'], ['/admin/shorts', 'Shorts', 'content'],
  ['/admin/exams', 'Exams', 'content'], ['/admin/messages', 'Messages', 'messages'], ['/admin/users', 'Users', 'users.view'],
];
const permFor = (path: string) => nav.find(([h]) => (h === '/admin' ? path === '/admin' || path.startsWith('/admin/courses') : path.startsWith(h)))?.[2] ?? 'staff';
const ROLE_LABEL: Record<string, string> = { ADMIN: 'Admin', EDITOR: 'Editor', SUPPORT: 'Support' };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const r = useRouter();
  const p = usePathname();
  const [me, setMe] = useState<{ role: string; permissions: string[] } | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'denied'>('loading');
  useEffect(() => {
    if (!tokens.get()) return void r.replace('/login');
    api('/admin/me').then((u) => { setMe(u); setState('ok'); }).catch((e) => (/401|log in|unauthor/i.test(String(e?.message)) ? r.replace('/login') : setState('denied')));
  }, [r]);
  if (state === 'loading') return <div className="wrap"><p className="muted">Loading…</p></div>;
  if (state === 'denied' || !me) return <div className="wrap"><h1>Staff only</h1><p className="muted">This account doesn't have admin access.</p><Link href="/skills" style={{ color: 'var(--primary)' }}>Back to app</Link></div>;

  const allowed = nav.filter(([, , perm]) => me.permissions.includes(perm));
  const canHere = me.permissions.includes(permFor(p));
  // land on the first section this role can use
  const home = allowed[0]?.[0];
  return (
    <div className="adm">
      <aside>
        <div className="row" style={{ marginBottom: 20, padding: '0 8px' }}><div className="logo">Z</div><b>Admin</b><span className="pill" style={{ marginLeft: 'auto' }}>{ROLE_LABEL[me.role] ?? me.role}</span></div>
        {allowed.map(([href, label]) => <Link key={href} href={href} className={(href === '/admin' ? p === '/admin' || p.startsWith('/admin/courses') : p.startsWith(href)) ? 'on' : ''}>{label}</Link>)}
        <Link href="/skills" style={{ marginTop: 24, color: 'var(--muted)' }}>← Learner app</Link>
      </aside>
      <main>
        {canHere ? children : (
          <><h1>No access</h1><p className="muted">Your role ({ROLE_LABEL[me.role] ?? me.role}) can't open this section.</p>
            {home && <Link href={home} style={{ color: 'var(--primary)', fontWeight: 700 }}>Go to {allowed[0][1]}</Link>}</>
        )}
      </main>
    </div>
  );
}
