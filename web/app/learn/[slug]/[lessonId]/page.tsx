'use client';
import { use, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/useRequireAuth';
import CourseShell from '@/components/CourseShell';
import { youtubeId } from '@/lib/youtube';

declare global { interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void } }

function loadYT(): Promise<any> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  return new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
    if (!document.getElementById('yt-iframe-api')) {
      const s = document.createElement('script'); s.id = 'yt-iframe-api'; s.src = 'https://www.youtube.com/iframe_api'; document.body.appendChild(s);
    }
  });
}

export default function Learn({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = use(params);
  const user = useRequireAuth();
  const r = useRouter();
  const vid = useRef<HTMLVideoElement>(null);
  const ytHost = useRef<HTMLDivElement>(null);
  const ytp = useRef<any>(null);
  const [course, setCourse] = useState<any>(null);
  const [pb, setPb] = useState<any>(null);
  const [err, setErr] = useState('');
  const last = useRef(0);
  const goNext = useRef(() => {});
  const saveYt = (completed = false) => {
    const t = Math.floor(ytp.current?.getCurrentTime?.() ?? 0);
    if (t > 0 || completed) api(`/lessons/${lessonId}/progress`, { method: 'PUT', body: JSON.stringify({ positionSec: t, completed }) }).catch(() => {});
  };

  useEffect(() => { if (user) api(`/courses/${slug}`).then(setCourse); }, [user, slug]);
  useEffect(() => {
    if (!user || !course) return;
    setPb(null); setErr('');
    (async () => {
      try {
        try { await api(`/courses/${course.id}/enroll`, { method: 'POST' }); } catch {}
        setPb(await api(`/lessons/${lessonId}/playback`));
      } catch (e: any) { setErr(e.message); }
    })();
  }, [user, course, lessonId]);

  const yt = youtubeId(pb?.videoUrl);
  useEffect(() => {
    if (!yt || !ytHost.current) return;
    let dead = false, timer: any;
    const el = document.createElement('div');
    ytHost.current.innerHTML = ''; ytHost.current.appendChild(el);
    loadYT().then((YT) => {
      if (dead) return;
      ytp.current = new YT.Player(el, {
        videoId: yt, width: '100%', height: '100%',
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, autoplay: 1, start: pb.resumeAtSec || 0 },
        events: {
          onStateChange: (e: any) => {
            if (e.data === YT.PlayerState.ENDED) { saveYt(true); goNext.current(); }
            if (e.data === YT.PlayerState.PAUSED) saveYt();
          },
        },
      });
      timer = setInterval(() => saveYt(), 10000);
    });
    return () => { dead = true; clearInterval(timer); saveYt(); try { ytp.current?.destroy(); } catch {} ytp.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yt, lessonId]);

  useEffect(() => {
    const v = vid.current;
    if (!v || !pb?.videoUrl || youtubeId(pb.videoUrl)) return;
    let hls: any;
    const start = () => { if (pb.resumeAtSec) v.currentTime = pb.resumeAtSec; v.play().catch(() => {}); };
    if (pb.videoUrl.endsWith('.m3u8') && !v.canPlayType('application/vnd.apple.mpegurl')) {
      import('hls.js').then(({ default: Hls }) => { hls = new Hls(); hls.loadSource(pb.videoUrl); hls.attachMedia(v); v.onloadedmetadata = start; });
    } else { v.src = pb.videoUrl; v.onloadedmetadata = start; }
    return () => hls?.destroy();
  }, [pb]);

  if (!course) return <div className="wrap"><p className="muted">Loading…</p></div>;
  const lessons: any[] = course.sections.flatMap((s: any) => s.lessons);
  const idx = lessons.findIndex((l) => l.id === lessonId);
  goNext.current = () => go(idx + 1);
  const save = (completed = false) => vid.current && api(`/lessons/${lessonId}/progress`, { method: 'PUT', body: JSON.stringify({ positionSec: Math.floor(vid.current.currentTime), completed }) }).catch(() => {});
  const go = (i: number) => lessons[i] && r.push(`/learn/${slug}/${lessons[i].id}`);

  return (
    <CourseShell
      course={course}
      lessonId={lessonId}
      media={err ? <div className="cl-banner"><span className="cl-banner-t">{err}</span></div> : yt ? (
        <div className="cl-video" style={{ background: '#000', aspectRatio: '16 / 9' }}><div ref={ytHost} style={{ width: '100%', height: '100%' }} /></div>
      ) : (
        <video ref={vid} controls playsInline className="cl-video"
          onTimeUpdate={(e) => { const t = Math.floor(e.currentTarget.currentTime); if (t - last.current >= 10) { last.current = t; save(); } }}
          onPause={() => save()}
          onEnded={() => { save(true); go(idx + 1); }} />
      )}
      actions={
        <div className="rowgap" style={{ margin: '4px 0 8px' }}>
          <button className="abtn sec" disabled={idx <= 0} onClick={() => go(idx - 1)}>‹ Prev</button>
          <button className="abtn sec" disabled={idx < 0 || idx >= lessons.length - 1} onClick={() => go(idx + 1)}>Next ›</button>
          {pb && <span className="muted" style={{ fontWeight: 600 }}>{pb.title}</span>}
        </div>
      }
    />
  );
}
