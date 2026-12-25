'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { getPrefs } from '@/lib/prefs';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { CardGrid } from '@/components/CourseCard';

export default function Skills() {
  const user = useRequireAuth();
  const [d, setD] = useState<any>(null);
  const [cats, setCats] = useState<any[]>([]);
  useEffect(() => {
    if (!user) return;
    const lang = getPrefs().courseLang;
    api(`/home/skills${lang ? `?lang=${lang}` : ''}`).then(setD);
    api('/categories').then(setCats);
  }, [user]);
  if (!user || !d) return <p className="muted">Loading…</p>;
  return (
    <>
      <div className="top"><div className="logo">Z</div>Skills</div>
      <div className="promo">
        <div><h2>Build job-ready skills</h2><p>Learn from practical video courses, at your own pace.</p></div>
        <a href="#explore" className="promo-btn">Explore now →</a>
      </div>
      {d.freeCourses.length > 0 && <section><h2 className="sec">Free Courses</h2><CardGrid items={d.freeCourses} /></section>}
      <h2 className="sec big" id="explore">Explore Courses</h2>
      {d.categories.map((cat: any) => (
        <section key={cat.id}><h3 className="sec-sub">{cat.name}</h3><CardGrid items={cat.courses} /></section>
      ))}
      {d.shorts.length > 0 && <section><h2 className="sec">Shorts</h2>
        <div className="rail">{d.shorts.map((s: any) => (
          <video key={s.id} src={s.videoUrl} controls preload="metadata" style={{ width: 160, aspectRatio: '9/16', objectFit: 'cover', flex: 'none', borderRadius: 12 }} />
        ))}</div></section>}
      <h2 className="sec">Browse by category</h2>
      <div className="grid2 catgrid">{cats.map((c) => <Link key={c.id} href={`/category/${c.slug}`} className="cat">{c.name}</Link>)}</div>
    </>
  );
}
