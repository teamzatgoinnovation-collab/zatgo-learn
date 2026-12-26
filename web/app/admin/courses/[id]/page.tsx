'use client';
import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, fmtDuration } from '@/lib/api';
import UploadButton from '@/components/UploadButton';

const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export default function CourseEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const r = useRouter();
  const [c, setC] = useState<any>(null);
  const [cats, setCats] = useState<any[]>([]);
  const [langs, setLangs] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const load = () => api(`/admin/courses/${id}`).then(setC);
  useEffect(() => { load(); api('/admin/categories').then(setCats); api('/languages').then(setLangs); }, [id]);
  if (!c) return <p className="muted">Loading…</p>;

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2000); };
  const saveCourse = async (patch: any) => { await api(`/admin/courses/${id}`, json('PATCH', patch)); flash('Saved'); load(); };
  const field = (k: string) => ({ value: c[k] ?? '', onChange: (e: any) => setC({ ...c, [k]: e.target.value }), onBlur: (e: any) => saveCourse({ [k]: e.target.value }) });
  const move = async (type: 'section' | 'lesson', list: any[], i: number, d: number) => {
    const ids = list.map((x) => x.id); const j = i + d; if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await api('/admin/reorder', json('POST', { type, ids })); load();
  };
  const addLesson = async (sid: string, patch: any = {}) => { await api(`/admin/sections/${sid}/lessons`, json('POST', patch)); load(); };
  const patchLesson = async (lid: string, patch: any) => { await api(`/admin/lessons/${lid}`, json('PATCH', patch)); load(); };

  return (
    <>
      <Link href="/admin" className="muted">← All courses</Link>
      <div className="rowgap" style={{ justifyContent: 'space-between', margin: '8px 0 16px' }}>
        <h1 style={{ margin: 0 }}>{c.title}</h1>
        <div className="rowgap">
          {msg && <span className="pill">{msg}</span>}
          <span className={'pill' + (c.status === 'DRAFT' ? ' draft' : '')}>{c.status}</span>
          <button className="abtn" onClick={() => saveCourse({ status: c.status === 'DRAFT' ? 'PUBLISHED' : 'DRAFT' })}>{c.status === 'DRAFT' ? 'Publish' : 'Unpublish'}</button>
          {c.status === 'PUBLISHED' && <Link className="abtn sec" href={`/course/${c.slug}`}>View</Link>}
          <button className="abtn del" onClick={async () => { if (confirm('Delete this course and all its lessons?')) { await api(`/admin/courses/${id}`, { method: 'DELETE' }); r.push('/admin'); } }}>Delete</button>
        </div>
      </div>

      <div className="panel">
        <div className="cols">
          <div><label>Title</label><input type="text" {...field('title')} /></div>
          <div><label>Instructor</label><input type="text" {...field('instructor')} /></div>
          <div><label>Category</label><select value={c.categoryId} onChange={(e) => saveCourse({ categoryId: e.target.value })}>{cats.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          <div><label>Language</label><select value={c.languageCode} onChange={(e) => saveCourse({ languageCode: e.target.value })}>{langs.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}</select></div>
        </div>
        <label>Description</label><textarea rows={3} {...field('description')} />
        <div className="rowgap" style={{ marginTop: 12 }}>
          <label className="rowgap" style={{ margin: 0 }}><input type="checkbox" checked={c.isFree} onChange={(e) => saveCourse({ isFree: e.target.checked })} /> Free course</label>
          <UploadButton kind="image" label={c.bannerUrl ? 'Replace banner' : 'Upload banner'} onDone={(url) => saveCourse({ bannerUrl: url })} />
          {c.bannerUrl && <img src={c.bannerUrl} alt="" style={{ height: 48, borderRadius: 8 }} />}
        </div>
      </div>

      <h2 style={{ marginTop: 28 }}>Sections &amp; lessons</h2>
      {c.sections.map((s: any, si: number) => (
        <div key={s.id} className="panel">
          <div className="rowgap">
            <input type="text" defaultValue={s.title} style={{ maxWidth: 360, fontWeight: 700 }}
              onBlur={(e) => e.target.value !== s.title && api(`/admin/sections/${s.id}`, json('PATCH', { title: e.target.value })).then(() => flash('Saved'))} />
            <button className="abtn sec" onClick={() => move('section', c.sections, si, -1)} disabled={si === 0}>↑</button>
            <button className="abtn sec" onClick={() => move('section', c.sections, si, 1)} disabled={si === c.sections.length - 1}>↓</button>
            <button className="abtn del" onClick={async () => { if (confirm('Delete section and its lessons?')) { await api(`/admin/sections/${s.id}`, { method: 'DELETE' }); load(); } }}>Delete</button>
          </div>
          {s.lessons.map((l: any, li: number) => (
            <div key={l.id} className="lrow">
              <div className="rowgap">
                <input type="text" defaultValue={l.title} style={{ maxWidth: 320 }}
                  onBlur={(e) => e.target.value !== l.title && patchLesson(l.id, { title: e.target.value })} />
                <span className="muted">{l.videoUrl ? `Video • ${fmtDuration(l.durationSec)}` : 'No video yet'}</span>
                <label className="rowgap" style={{ margin: 0 }}><input type="checkbox" checked={l.isFreePreview} onChange={(e) => patchLesson(l.id, { isFreePreview: e.target.checked })} /> Free preview</label>
                <button className="abtn sec" disabled={li === 0} onClick={() => move('lesson', s.lessons, li, -1)}>↑</button>
                <button className="abtn sec" disabled={li === s.lessons.length - 1} onClick={() => move('lesson', s.lessons, li, 1)}>↓</button>
                <button className="abtn del" onClick={async () => { await api(`/admin/lessons/${l.id}`, { method: 'DELETE' }); load(); }}>✕</button>
              </div>
              <div className="rowgap" style={{ marginTop: 8 }}>
                <UploadButton kind="video" label={l.videoUrl ? 'Replace video' : 'Upload video'} onDone={(url, dur) => patchLesson(l.id, { videoUrl: url, durationSec: dur })} />
                <input key={l.videoUrl ?? ''} type="text" placeholder="Paste a YouTube link (or an mp4 / m3u8 URL)" defaultValue={l.videoUrl ?? ''} style={{ flex: 1, minWidth: 220 }}
                  onBlur={(e) => e.target.value !== (l.videoUrl ?? '') && patchLesson(l.id, { videoUrl: e.target.value })} />
                <input key={l.durationSec} type="number" min={0} title="Duration (seconds)" defaultValue={l.durationSec} style={{ width: 90 }}
                  onBlur={(e) => Number(e.target.value) !== l.durationSec && patchLesson(l.id, { durationSec: Number(e.target.value) })} />
              </div>
            </div>
          ))}
          <div style={{ marginTop: 12 }}><button className="abtn sec" onClick={() => addLesson(s.id)}>+ Add lesson</button></div>
        </div>
      ))}
      <button className="abtn" onClick={async () => { await api(`/admin/courses/${id}/sections`, json('POST', { title: 'New section' })); load(); }}>+ Add section</button>
    </>
  );
}
