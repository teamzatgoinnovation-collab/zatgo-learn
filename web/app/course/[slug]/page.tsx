'use client';
import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/useRequireAuth';
import CourseShell from '@/components/CourseShell';

export default function Course({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const user = useRequireAuth();
  const [c, setC] = useState<any>(null);
  useEffect(() => { if (user) api(`/courses/${slug}`).then(setC).catch(() => setC(false)); }, [user, slug]);
  if (c === false) return <div className="wrap"><p>Course not found.</p><Link href="/skills" style={{ color: 'var(--primary)' }}>Back</Link></div>;
  if (!c) return <div className="wrap"><p className="muted">Loading…</p></div>;
  const first = c.sections.flatMap((s: any) => s.lessons)[0];
  return (
    <CourseShell
      course={c}
      media={
        <div className="cl-banner" style={c.bannerUrl ? { backgroundImage: `url(${c.bannerUrl})` } : undefined}>
          {c.isFree && <span className="fbadge">FREE</span>}
          {!c.bannerUrl && <span className="cl-banner-t">{c.title}</span>}
        </div>
      }
      actions={first && <Link href={`/learn/${c.slug}/${first.id}`} className="btn pill start-btn">Start learning</Link>}
    />
  );
}
