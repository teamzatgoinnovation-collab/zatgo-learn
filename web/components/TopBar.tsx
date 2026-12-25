'use client';
import Link from 'next/link';
import { IconMenu } from './Icons';
import UserPill from './UserPill';

export default function TopBar() {
  const toggle = () => { const d = document.documentElement; d.dataset.side = d.dataset.side === 'hidden' ? '' : 'hidden'; };
  return (
    <header className="topbar">
      <button className="icon-btn plain" onClick={toggle} aria-label="Toggle menu"><IconMenu /></button>
      <Link href="/skills" className="brand"><span className="logo">Z</span>ZatGo Learn</Link>
      <span className="sp" />
      <UserPill />
    </header>
  );
}
