import type { Metadata } from 'next';
import { PageHero } from '@/components/Ui';
import { PlanWizard } from '@/components/PlanWizard';
import { db } from '@/lib/db';
import { first } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Plan your function — checklist & budget',
  description: 'Tell us your event type, city, guest count and budget. Get a checklist of venue, catering, decoration, photography, transport and more — with vendors to explore for each.',
  alternates: { canonical: '/plan' },
};

export default async function PlanPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const [cities, eventTypes] = await Promise.all([
    db.city.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' }, include: { areas: { where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], select: { slug: true, name: true } } } }),
    db.eventType.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' }, select: { id: true, slug: true, name: true } }),
  ]);
  return (
    <>
      <PageHero title="Plan your function" intro="Event, city, guests, budget — then a checklist of everything you may need, with vendors to explore for each item." crumbs={[{ href: '/', label: 'Home' }, { label: 'Plan your function' }]} />
      <div className="container-page py-10">
        <PlanWizard cities={cities.map((c) => ({ id: c.id, slug: c.slug, name: c.name, areas: c.areas }))} eventTypes={eventTypes} initial={{ city: first(sp.city), event: first(sp.event), area: first(sp.area) }} />
      </div>
    </>
  );
}
