'use client';
import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { CardGrid } from '@/components/CourseCard';
import TopBar from '@/components/TopBar';
import SideBar from '@/components/SideBar';
import Nav from '@/components/Nav';

export default function Category({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const user = useRequireAuth();
  const [items, setItems] = useState<any[] | null>(null);
  useEffect(() => { if (user) api(`/courses?category=${slug}`).then((d) => setItems(d.items)); }, [user, slug]);
  return (
    <div className="app-shell">
      <TopBar /><SideBar />
      <div className="app-main">
        <Link href="/skills" className="muted">← Back</Link>
        <h1 style={{ textTransform: 'capitalize' }}>{slug.replace(/-/g, ' ')}</h1>
        {!items ? <p className="muted">Loading…</p> : items.length === 0 ? <p className="muted">No courses yet.</p> : <CardGrid items={items} />}
      </div>
      <Nav />
    </div>
  );
}
