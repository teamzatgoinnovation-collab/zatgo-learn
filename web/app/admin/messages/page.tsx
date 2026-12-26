'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function Messages() {
  const [list, setList] = useState<any[]>([]);
  const [err, setErr] = useState('');
  useEffect(() => { api('/admin/messages').then(setList).catch((e) => setErr(e.message)); }, []);
  return (
    <>
      <h1>Messages</h1>
      {err && <div className="err">{err}</div>}
      {!err && list.length === 0 && <p className="muted">No messages yet.</p>}
      <table><thead><tr><th>Received</th><th>From</th><th>Message</th></tr></thead><tbody>
        {list.map((m) => (
          <tr key={m.id}>
            <td>{new Date(m.createdAt).toLocaleString()}</td>
            <td><b>{m.name}</b><br /><span className="muted">{m.email}</span></td>
            <td style={{ whiteSpace: 'pre-wrap' }}>{m.message}</td>
          </tr>
        ))}
      </tbody></table>
    </>
  );
}
