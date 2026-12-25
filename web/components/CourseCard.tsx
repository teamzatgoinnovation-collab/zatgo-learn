import Link from 'next/link';

export default function CourseCard({ c }: { c: any }) {
  return (
    <Link href={`/course/${c.slug}`} className="ccard">
      <div className="ccard-img" style={c.bannerUrl ? { backgroundImage: `url(${c.bannerUrl})` } : undefined}>
        {c.isFree && <span className="fbadge">FREE</span>}
        {!c.bannerUrl && <span className="ccard-t">{c.title}</span>}
      </div>
      <div className="ccard-b">
        <div className="ccard-title">{c.title}</div>
        <div className="ccard-by">By {c.instructor}</div>
      </div>
    </Link>
  );
}

/** Mobile: horizontal rail. Desktop: 4-column grid. */
export function CardGrid({ items }: { items: any[] }) {
  return <div className="cgrid">{items.map((c) => <CourseCard key={c.id} c={c} />)}</div>;
}
