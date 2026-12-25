'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { fmtDuration } from '@/lib/api';
import { IconChevron, IconPlay } from './Icons';
import UserPill from './UserPill';

/** Shared two-column layout for the course page and the lesson player. */
export default function CourseShell({ course, lessonId, media, actions }: {
  course: any; lessonId?: string; media: React.ReactNode; actions?: React.ReactNode;
}) {
  const r = useRouter();
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [more, setMore] = useState(false);
  const desc: string = course.description ?? '';
  const long = desc.length > 220;
  return (
    <div className="cl-page">
      <header className="cl-head">
        <div>
          <button className="cl-back" onClick={() => (history.length > 1 ? r.back() : r.push('/skills'))}>‹ Back</button>
          <div className="cl-title">{course.title}</div>
        </div>
        <UserPill />
      </header>
      <div className="cl">
        <div className="cl-main">
          {media}
          <h2 className="cl-h">{course.title}</h2>
          {actions}
          <h3 className="cl-sub">About</h3>
          <p className={'about' + (more || !long ? ' open' : '')}>{desc || 'No description yet.'}</p>
          {long && <button className="link-btn" onClick={() => setMore(!more)}>{more ? 'Show less' : 'Show more'}</button>}
          <h3 className="cl-sub">Instructor</h3>
          <div className="row"><span className="avatar-md">{(course.instructor ?? 'Z')[0]}</span><b>{course.instructor}</b></div>
        </div>
        <aside className="lessons-card">
          <div className="lc-tab">LESSONS</div>
          <div className="lc-body">
            {course.sections.map((s: any) => (
              <div key={s.id}>
                <button className="lc-sec" onClick={() => setClosed({ ...closed, [s.id]: !closed[s.id] })}>
                  <span>{s.title}</span><IconChevron up={!closed[s.id]} />
                </button>
                {!closed[s.id] && s.lessons.map((l: any) => (
                  <Link key={l.id} href={`/learn/${course.slug}/${l.id}`} className={'lc-item' + (l.id === lessonId ? ' cur' : '')}>
                    <span className="lc-ico"><IconPlay /></span>
                    <span><b>{l.title}</b><small>Video • {fmtDuration(l.durationSec)} mins</small></span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
