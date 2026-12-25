'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, post } from '@/lib/api';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function Courses() {
  const r = useRouter();
  const [list, setList] = useState<any[]>([]);
  const [cats, setCats] = useState<any[]>([]);
  const [langs, setLangs] = useState<any[]>([]);
  const [f, setF] = useState({ title: '', categoryId: '', languageCode: 'ml' });
  const [err, setErr] = useState('');
  const load = () => api('/admin/courses').then(setList);
  useEffect(() => { load(); api('/admin/categories').then((c) => { setCats(c); setF((x) => ({ ...x, categoryId: c[0]?.id ?? '' })); }); api('/languages').then(setLangs); }, []);
  const create = async () => {
    setErr('');
    try { const c = await post('/admin/courses', { ...f, slug: slugify(f.title) }); r.push(`/admin/courses/${c.id}`); }
    catch (e: any) { setErr(e.message); }
  };
  return (
    <>
      <h1>Courses</h1>
      <div className="panel">
        <b>New course</b>
        <div className="cols">
          <div><label>Title</label><input type="text" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
          <div><label>Category</label><select value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label>Language</label><select value={f.languageCode} onChange={(e) => setF({ ...f, languageCode: e.target.value })}>{langs.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</select></div>
        </div>
        {err && <div className="err">{err}</div>}
        <div style={{ marginTop: 12 }}><button className="abtn" disabled={f.title.trim().length < 2} onClick={create}>Create &amp; edit</button></div>
      </div>
      <table>
        <thead><tr><th>Title</th><th>Category</th><th>Lang</th><th>Status</th><th /></tr></thead>
        <tbody>
          {list.map((c) => (
            <tr key={c.id}>
              <td><b>{c.title}</b> {c.isFree && <span className="pill">Free</span>}</td><td>{c.category.name}</td><td>{c.languageCode}</td>
              <td><span className={'pill' + (c.status === 'DRAFT' ? ' draft' : '')}>{c.status}</span></td>
              <td><Link href={`/admin/courses/${c.id}`} style={{ color: 'var(--primary)', fontWeight: 700 }}>Edit</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
