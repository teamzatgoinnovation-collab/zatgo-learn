'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export default function Exams() {
  const [list, setList] = useState<any[]>([]);
  const [f, setF] = useState({ title: '', category: '' });
  const [err, setErr] = useState('');
  const load = () => api('/admin/exams').then(setList);
  useEffect(() => { load(); }, []);
  return (
    <>
      <h1>Exams</h1>
      <div className="panel rowgap">
        <input type="text" placeholder="Exam title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} style={{ maxWidth: 260 }} />
        <input type="text" placeholder="Category (e.g. Banking)" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} style={{ maxWidth: 220 }} />
        <button className="abtn" disabled={f.title.trim().length < 2 || !f.category.trim()} onClick={async () => {
          setErr(''); try { await api('/admin/exams', json('POST', { ...f, slug: slugify(f.title) })); setF({ title: '', category: '' }); load(); } catch (e: any) { setErr(e.message); }
        }}>Add</button>
      </div>
      {err && <div className="err">{err}</div>}
      <table><thead><tr><th>Title</th><th>Category</th><th /></tr></thead><tbody>
        {list.map((e) => (
          <tr key={e.id}>
            <td><input type="text" defaultValue={e.title} onBlur={(x) => x.target.value !== e.title && api(`/admin/exams/${e.id}`, json('PATCH', { title: x.target.value }))} /></td>
            <td><input type="text" defaultValue={e.category} onBlur={(x) => x.target.value !== e.category && api(`/admin/exams/${e.id}`, json('PATCH', { category: x.target.value }))} /></td>
            <td><button className="abtn del" onClick={async () => { await api(`/admin/exams/${e.id}`, { method: 'DELETE' }); load(); }}>Delete</button></td>
          </tr>
        ))}
      </tbody></table>
    </>
  );
}
