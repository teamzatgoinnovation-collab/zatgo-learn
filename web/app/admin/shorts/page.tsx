'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import UploadButton from '@/components/UploadButton';

const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export default function Shorts() {
  const [list, setList] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const load = () => api('/admin/shorts').then(setList);
  useEffect(() => { load(); }, []);
  return (
    <>
      <h1>Shorts</h1>
      <div className="panel rowgap">
        <input type="text" placeholder="Short title" value={title} onChange={(e) => setTitle(e.target.value)} style={{ maxWidth: 300 }} />
        <UploadButton kind="video" label="Upload video & add" onDone={async (url) => { await api('/admin/shorts', json('POST', { title: title.trim() || 'Untitled short', videoUrl: url })); setTitle(''); load(); }} />
      </div>
      <table><thead><tr><th>Title</th><th>Preview</th><th /></tr></thead><tbody>
        {list.map((s) => (
          <tr key={s.id}>
            <td><input type="text" defaultValue={s.title} onBlur={(e) => e.target.value !== s.title && api(`/admin/shorts/${s.id}`, json('PATCH', { title: e.target.value }))} /></td>
            <td><video src={s.videoUrl} controls preload="metadata" style={{ width: 140, aspectRatio: '16/9' }} /></td>
            <td><button className="abtn del" onClick={async () => { await api(`/admin/shorts/${s.id}`, { method: 'DELETE' }); load(); }}>Delete</button></td>
          </tr>
        ))}
      </tbody></table>
    </>
  );
}
