'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const tabs = [['/exams', 'Exams', '📘'], ['/skills', 'Skills', '🧠'], ['/more', 'More', '▦']];
export default function Nav() {
  const p = usePathname();
  return (
    <nav className="nav">
      {tabs.map(([href, label, icon]) => (
        <Link key={href} href={href} className={p.startsWith(href) ? 'on' : ''}><span style={{ fontSize: 20 }}>{icon}</span>{label}</Link>
      ))}
    </nav>
  );
}
