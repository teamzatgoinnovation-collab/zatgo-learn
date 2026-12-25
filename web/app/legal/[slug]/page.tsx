'use client';
import { use, useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function Legal({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [p, setP] = useState<any>(null);
  useEffect(() => { api(`/legal/${slug}`).then(setP).catch(() => setP(false)); }, [slug]);
  return (
    <div className="wrap">
      <a href="javascript:history.back()" className="muted">← Back</a>
      {p === false ? <p>Not found.</p> : !p ? <p className="muted">Loading…</p> : <><h1>{p.title}</h1><p style={{ lineHeight: 1.6 }}>{p.content}</p></>}
    </div>
  );
}
