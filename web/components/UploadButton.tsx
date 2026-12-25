'use client';
import { useRef, useState } from 'react';
import { uploadFile, videoDuration } from '@/lib/upload';

export default function UploadButton({ kind, label, onDone }: {
  kind: 'video' | 'image'; label: string; onDone: (url: string, durationSec: number) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [pct, setPct] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const pick = async (f?: File) => {
    if (!f) return;
    setErr(''); setPct(0);
    try {
      const dur = kind === 'video' ? await videoDuration(f) : 0;
      const url = await uploadFile(f, kind, setPct);
      onDone(url, dur);
    } catch (e: any) { setErr(e.message); }
    setPct(null);
    if (ref.current) ref.current.value = '';
  };
  return (
    <span>
      <input ref={ref} type="file" hidden accept={kind === 'video' ? 'video/*' : 'image/*'} onChange={(e) => pick(e.target.files?.[0])} />
      <button type="button" className="abtn sec" disabled={pct !== null} onClick={() => ref.current?.click()}>
        {pct !== null ? `Uploading ${pct}%` : label}
      </button>
      {pct !== null && <div className="bar"><i style={{ width: pct + '%' }} /></div>}
      {err && <div className="err">{err}</div>}
    </span>
  );
}
