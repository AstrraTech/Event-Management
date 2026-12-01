import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { ListingGrid } from '@/components/ListingCard';
import { EmptyState, PageHero, Section } from '@/components/Ui';
import { db } from '@/lib/db';
import { areaCounts, categoryCounts, getCityBySlug, getServiceCategories, listingCardInclude } from '@/lib/queries';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ city: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city } = await params;
  const c = await getCityBySlug(city);
  if (!c) return {};
  return { title: `Function halls & event services in ${c.name}`, description: `Find function halls, caterers, decorators, photographers and more in ${c.name}, ${c.state}. Browse by area and event type.`, alternates: { canonical: `/cities/${c.slug}` } };
}

export default async function CityPage({ params }: Props) {
  const { city } = await params;
  const c = await getCityBySlug(city);
  if (!c) notFound();
  if (!c.isActive)
    return (
      <>
        <PageHero title={`${c.name} is coming soon`} crumbs={[{ href: '/', label: 'Home' }, { href: '/cities', label: 'Cities' }, { label: c.name }]} />
        <div className="container-page mt-10"><EmptyState title="We haven't launched here yet" body="We are launching city by city so every listing is genuine. Own a hall or offer services here? Register early." action={<Link href="/list-your-business" className="btn-primary btn">List your business</Link>} /></div>
      </>
    );
  const [cats, counts, aCounts, featured] = await Promise.all([
    getServiceCategories(), categoryCounts({ city: c.slug }), areaCounts(c.id),
    db.listing.findMany({ where: { status: 'APPROVED', cityId: c.id }, include: listingCardInclude, orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }], take: 6 }),
  ]);
  return (
    <>
      <PageHero title={`Function halls & event services in ${c.name}`} intro={`Choose your area, then see halls and services nearby.`} crumbs={[{ href: '/', label: 'Home' }, { href: '/cities', label: 'Cities' }, { label: c.name }]}>
        <div className="flex flex-wrap gap-2"><Link className="btn-primary btn" href={`/venues?city=${c.slug}`}>Browse halls</Link><Link className="btn-outline btn" href={`/plan?city=${c.slug}`}>Plan my function</Link></div>
      </PageHero>
      <Section title={`Areas in ${c.name}`}>
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {c.areas.map((a) => (
            <li key={a.id}><Link href={`/cities/${c.slug}/area/${a.slug}`} className="card block p-3.5 transition-shadow hover:shadow-lift"><span className="font-semibold">{a.name}</span><span className="block text-xs text-ink-mute">{aCounts.get(a.id) ? `${aCounts.get(a.id)} listed` : 'No listings yet'}</span></Link></li>
          ))}
        </ul>
      </Section>
      <Section title="Services">
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {cats.map((k) => (
            <li key={k.id}><Link href={`/cities/${c.slug}/category/${k.slug}`} className="card flex items-center gap-3 p-3.5 hover:shadow-lift"><span className="grid h-10 w-10 place-items-center rounded-xl bg-peacock-50 text-peacock-600"><Icon name={k.icon} size={20} /></span><span className="text-sm font-semibold">{k.name}<span className="block text-xs font-normal text-ink-mute">{counts.get(k.id) ?? 0} listed</span></span></Link></li>
          ))}
        </ul>
      </Section>
      {featured.length > 0 && <Section title="Listed in this city"><ListingGrid items={featured} /></Section>}
    </>
  );
}
