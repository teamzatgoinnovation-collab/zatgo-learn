'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

const ROLES = [['LEARNER', 'Learner'], ['SUPPORT', 'Support'], ['EDITOR', 'Editor'], ['ADMIN', 'Admin']];
const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export default function Users() {
  const [me, setMe] = useState<any>(null);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [skip, setSkip] = useState(0);
  const [data, setData] = useState<{ items: any[]; total: number }>({ items: [], total: 0 });
  const [err, setErr] = useState('');

  useEffect(() => { api('/admin/me').then(setMe); }, []);
  const canManage = me?.permissions?.includes('users.manage');
  const load = useCallback(() => {
    const qs = new URLSearchParams({ q, role, skip: String(skip) });
    api(`/admin/users?${qs}`).then(setData).catch((e) => setErr(e.message));
  }, [q, role, skip]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const patch = async (id: string, body: object) => {
    setErr('');
    try { await api(`/admin/users/${id}`, json('PATCH', body)); load(); } catch (e: any) { setErr(e.message); load(); }
  };

  return (
    <>
      <h1>Users</h1>
      <div className="panel rowgap">
        <input type="text" placeholder="Search name, email or phone" value={q} onChange={(e) => { setQ(e.target.value); setSkip(0); }} style={{ maxWidth: 280 }} />
        <select value={role} onChange={(e) => { setRole(e.target.value); setSkip(0); }} style={{ maxWidth: 160 }}>
          <option value="">All roles</option>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <span className="muted">{data.total} user{data.total === 1 ? '' : 's'}</span>
      </div>
      {err && <div className="err">{err}</div>}
      <table>
        <thead><tr><th>Name</th><th>Contact</th><th>Sign-in</th><th>Joined</th><th>Role</th><th>Status</th></tr></thead>
        <tbody>
          {data.items.map((u) => {
            const self = u.id === me?.id;
            return (
              <tr key={u.id}>
                <td><b>{u.name || '—'}</b>{self && <> <span className="pill">You</span></>}</td>
                <td>{u.email || u.phone}</td>
                <td>{u.provider.toLowerCase()}</td>
                <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                <td>
                  {canManage && !self ? (
                    <select value={u.role} onChange={(e) => {
                      const to = e.target.value;
                      if (confirm(`Change role of ${u.email || u.phone} to ${to}?`)) patch(u.id, { role: to }); else load();
                    }}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                  ) : <span className="pill">{u.role.toLowerCase()}</span>}
                </td>
                <td>
                  {u.suspendedAt ? <span className="pill draft">Suspended</span> : <span className="pill">Active</span>}{' '}
                  {canManage && !self && (
                    <button className={'abtn ' + (u.suspendedAt ? 'sec' : 'del')} style={{ fontSize: 14, padding: '9px 16px' }} onClick={() => {
                      if (confirm(`${u.suspendedAt ? 'Restore' : 'Suspend'} ${u.email || u.phone}?`)) patch(u.id, { suspended: !u.suspendedAt });
                    }}>{u.suspendedAt ? 'Restore' : 'Suspend'}</button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="rowgap" style={{ marginTop: 16 }}>
        <button className="abtn sec" disabled={skip === 0} onClick={() => setSkip(Math.max(0, skip - 50))}>Previous</button>
        <button className="abtn sec" disabled={skip + 50 >= data.total} onClick={() => setSkip(skip + 50)}>Next</button>
      </div>
      <p className="muted" style={{ marginTop: 20 }}>
        <b>Learner</b>: no admin access. <b>Support</b>: view users and contact messages. <b>Editor</b>: manage courses, lessons, shorts, exams and uploads.
        <b> Admin</b>: everything, including users and roles. Suspending a user signs them out and blocks sign-in.
      </p>
    </>
  );
}
