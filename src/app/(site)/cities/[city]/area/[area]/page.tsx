import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { ListingGrid } from '@/components/ListingCard';
import { EmptyState, PageHero, Section } from '@/components/Ui';
import { db } from '@/lib/db';
import { categoryCounts, getServiceCategories, listingCardInclude } from '@/lib/queries';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ city: string; area: string }> };

async function load(city: string, area: string) {
  return db.area.findFirst({ where: { slug: area, isActive: true, city: { slug: city, isActive: true } }, include: { city: true } });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city, area } = await params;
  const a = await load(city, area);
  if (!a) return {};
  return { title: `Function halls & event services in ${a.name}, ${a.city.name}`, description: `Banquet halls, caterers, decorators, photographers and more in ${a.name}, ${a.city.name}.`, alternates: { canonical: `/cities/${a.city.slug}/area/${a.slug}` } };
}

export default async function AreaPage({ params }: Props) {
  const { city, area } = await params;
  const a = await load(city, area);
  if (!a) notFound();
  const [cats, counts, venues, vendors] = await Promise.all([
    getServiceCategories(), categoryCounts({ city, area }),
    db.listing.findMany({ where: { status: 'APPROVED', areaId: a.id, kind: 'VENUE' }, include: listingCardInclude, orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }], take: 6 }),
    db.listing.findMany({ where: { status: 'APPROVED', areaId: a.id, kind: 'VENDOR' }, include: listingCardInclude, orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }], take: 6 }),
  ]);
  return (
    <>
      <PageHero title={`Function halls & services in ${a.name}, ${a.city.name}`} crumbs={[{ href: '/', label: 'Home' }, { href: '/cities', label: 'Cities' }, { href: `/cities/${a.city.slug}`, label: a.city.name }, { label: a.name }]}>
        <Link className="btn-primary btn" href={`/explore?city=${a.city.slug}&area=${a.slug}`}>See everything for my function</Link>
      </PageHero>
      <Section title={`Halls in ${a.name}`} action={<Link className="btn-ghost btn btn-sm" href={`/venues?city=${a.city.slug}&area=${a.slug}`}>Filter halls</Link>}>
        {venues.length ? <ListingGrid items={venues} /> : <EmptyState title={`No halls listed in ${a.name} yet`} body="Try nearby areas, or search the whole city." action={<Link className="btn-outline btn btn-sm" href={`/venues?city=${a.city.slug}`}>Halls in {a.city.name}</Link>} />}
      </Section>
      <Section title="Services nearby">
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {cats.map((k) => (
            <li key={k.id}><Link href={`/services?city=${a.city.slug}&area=${a.slug}&category=${k.slug}`} className="card flex items-center gap-3 p-3.5 hover:shadow-lift"><span className="grid h-10 w-10 place-items-center rounded-xl bg-peacock-50 text-peacock-600"><Icon name={k.icon} size={20} /></span><span className="text-sm font-semibold">{k.name}<span className="block text-xs font-normal text-ink-mute">{counts.get(k.id) ?? 0} here</span></span></Link></li>
          ))}
        </ul>
      </Section>
      {vendors.length > 0 && <Section title={`Vendors in ${a.name}`}><ListingGrid items={vendors} /></Section>}
    </>
  );
}
