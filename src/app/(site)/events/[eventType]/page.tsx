import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { ListingGrid } from '@/components/ListingCard';
import { PageHero, Section } from '@/components/Ui';
import { db } from '@/lib/db';
import { site } from '@/config/site';
import { listingCardInclude } from '@/lib/queries';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ eventType: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventType } = await params;
  const e = await db.eventType.findUnique({ where: { slug: eventType } });
  if (!e) return {};
  return { title: `${e.name} planning in Pune — halls, vendors & checklist`, description: e.description ?? `Plan your ${e.name.toLowerCase()} in Pune: venues, catering, decoration and more.`, alternates: { canonical: `/events/${e.slug}` } };
}

export default async function EventPage({ params }: Props) {
  const { eventType } = await params;
  const e = await db.eventType.findFirst({ where: { slug: eventType, isActive: true }, include: { categories: { include: { category: true }, orderBy: { priority: 'asc' } } } });
  if (!e) notFound();
  const listings = await db.listing.findMany({ where: { status: 'APPROVED', eventTypes: { some: { id: e.id } } }, include: listingCardInclude, orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }], take: 6 });
  return (
    <>
      <PageHero title={`Planning a ${e.name.toLowerCase()}?`} intro={e.description ?? undefined} crumbs={[{ href: '/', label: 'Home' }, { label: e.name }]}>
        <div className="flex flex-wrap gap-2"><Link href={`/plan?event=${e.slug}&city=${site.launchCitySlug}`} className="btn-accent btn">Build my checklist</Link><Link href={`/venues?event=${e.slug}`} className="btn-outline btn">Halls for {e.name.toLowerCase()}</Link></div>
      </PageHero>
      <Section title="What you will usually need">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {e.categories.filter((c) => c.category.isActive).map((c) => (
            <li key={c.categoryId}><Link href={c.category.isVenue ? `/venues?event=${e.slug}` : `/services?event=${e.slug}&category=${c.category.slug}`} className="card flex items-center gap-3 p-4 hover:shadow-lift">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-peacock-50 text-peacock-600"><Icon name={c.category.icon} size={22} /></span>
              <span className="text-sm font-semibold">{c.category.name}<span className="block text-xs font-normal text-ink-mute">{c.essential ? 'Usually needed' : 'Optional'}</span></span></Link></li>
          ))}
        </ul>
      </Section>
      {listings.length > 0 && <Section title={`Listings for ${e.name.toLowerCase()}`}><ListingGrid items={listings} /></Section>}
    </>
  );
}
