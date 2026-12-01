import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { ListingGrid } from '@/components/ListingCard';
import { PageHero, Section } from '@/components/Ui';
import { db } from '@/lib/db';
import { first } from '@/lib/utils';
import { getCityBySlug, getEventTypes, listingCardInclude } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Halls & services for your function', robots: { index: false, follow: true } };

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const citySlug = first(sp.city), areaSlug = first(sp.area), eventSlug = first(sp.event);
  const [city, events] = await Promise.all([citySlug ? getCityBySlug(citySlug) : null, getEventTypes()]);

  if (!city || !city.isActive)
    return (
      <>
        <PageHero title="Choose your city first" intro="Pick a city, area and function type on the home page to see everything available." crumbs={[{ href: '/', label: 'Home' }, { label: 'Explore' }]}>
          <Link href="/" className="btn-primary btn">Back to home</Link>
        </PageHero>
      </>
    );

  const area = areaSlug ? city.areas.find((a) => a.slug === areaSlug) : undefined;
  const event = eventSlug ? events.find((e) => e.slug === eventSlug) : undefined;
  const where = { status: 'APPROVED' as const, cityId: city.id, ...(area ? { areaId: area.id } : {}), ...(event ? { eventTypes: { some: { id: event.id } } } : {}) };

  const eventCats = event
    ? await db.eventTypeCategory.findMany({ where: { eventTypeId: event.id, category: { isActive: true } }, include: { category: true }, orderBy: { priority: 'asc' } })
    : (await db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } })).map((category) => ({ category }));

  const groups = await Promise.all(
    eventCats.map(async ({ category }) => ({
      category,
      total: await db.listing.count({ where: { ...where, categoryId: category.id } }),
      items: await db.listing.findMany({ where: { ...where, categoryId: category.id }, include: listingCardInclude, orderBy: [{ isFeatured: 'desc' }, { verifiedAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }], take: 3 }),
    })),
  );

  const qs = new URLSearchParams({ city: city.slug, ...(area ? { area: area.slug } : {}), ...(event ? { event: event.slug } : {}) });
  const title = `${event ? event.name : 'Your function'} in ${area ? `${area.name}, ` : ''}${city.name}`;
  return (
    <>
      <PageHero title={title} intro="Here is everything available for your function. Open a section to compare, or build a full checklist with a budget." crumbs={[{ href: '/', label: 'Home' }, { label: 'Explore' }]}>
        <div className="flex flex-wrap gap-2">
          <Link href={`/plan?${qs}`} className="btn-accent btn">Plan my function</Link>
          <Link href="/" className="btn-outline btn">Change selection</Link>
        </div>
      </PageHero>
      {groups.map(({ category, total, items }) => {
        const href = category.isVenue ? `/venues?${qs}` : `/services?${qs}&category=${category.slug}`;
        return (
          <Section key={category.id} className="!mt-12"
            title={category.name}
            action={total > 0 ? <Link href={href} className="btn-ghost btn btn-sm">View all {total}</Link> : undefined}>
            {items.length ? <ListingGrid items={items} /> : (
              <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
                <p className="flex items-center gap-3 text-ink-soft"><Icon name={category.icon} size={20} className="text-peacock-600" /> No {category.name.toLowerCase()} listed {area ? `in ${area.name}` : `in ${city.name}`} yet.</p>
                <Link href={`/contact?topic=${encodeURIComponent(category.name)}`} className="btn-outline btn btn-sm">Ask our team to find one</Link>
              </div>
            )}
          </Section>
        );
      })}
    </>
  );
}
