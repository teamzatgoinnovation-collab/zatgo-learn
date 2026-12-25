'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconExams, IconHeadset, IconSkills } from './Icons';

const items = [
  { href: '/exams', label: 'Exams', icon: <IconExams /> },
  { href: '/skills', label: 'Skills', icon: <IconSkills /> },
  { href: '/contact', label: 'Contact us', icon: <IconHeadset /> },
];
export default function SideBar() {
  const p = usePathname();
  return (
    <aside className="sidebar">
      {items.map((i) => (
        <Link key={i.href} href={i.href} className={'side-item' + (p.startsWith(i.href) ? ' on' : '')}>{i.icon}<span>{i.label}</span></Link>
      ))}
    </aside>
  );
}
