'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export default function Categories() {
  const [list, setList] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const load = () => api('/admin/categories').then(setList);
  useEffect(() => { load(); }, []);
  const run = async (f: () => Promise<any>) => { setErr(''); try { await f(); load(); } catch (e: any) { setErr(e.message); } };
  return (
    <>
      <h1>Categories</h1>
      <div className="panel rowgap">
        <input type="text" placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} style={{ maxWidth: 320 }} />
        <button className="abtn" disabled={name.trim().length < 2} onClick={() => run(async () => { await api('/admin/categories', json('POST', { name, slug: slugify(name), order: list.length })); setName(''); })}>Add</button>
      </div>
      {err && <div className="err">{err}</div>}
      <table><thead><tr><th>Name</th><th>Slug</th><th>Order</th><th /></tr></thead><tbody>
        {list.map((c) => (
          <tr key={c.id}>
            <td><input type="text" defaultValue={c.name} onBlur={(e) => e.target.value !== c.name && run(() => api(`/admin/categories/${c.id}`, json('PATCH', { name: e.target.value })))} /></td>
            <td className="muted">{c.slug}</td>
            <td><input type="number" defaultValue={c.order} style={{ width: 80 }} onBlur={(e) => Number(e.target.value) !== c.order && run(() => api(`/admin/categories/${c.id}`, json('PATCH', { order: Number(e.target.value) })))} /></td>
            <td><button className="abtn del" onClick={() => confirm('Delete category?') && run(() => api(`/admin/categories/${c.id}`, { method: 'DELETE' }))}>Delete</button></td>
          </tr>
        ))}
      </tbody></table>
    </>
  );
}
