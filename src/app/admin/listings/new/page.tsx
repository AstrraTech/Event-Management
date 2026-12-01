import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { ListingForm } from '@/components/admin/AdminForms';
import { first } from '@/lib/utils';

export const metadata = { title: 'New listing' };

export default async function NewListing({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const [cities, areas, categories, eventTypes] = await Promise.all([
    db.city.findMany({ orderBy: [{ isActive: 'desc' }, { name: 'asc' }] }), db.area.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, cityId: true } }),
    db.category.findMany({ orderBy: { sortOrder: 'asc' } }), db.eventType.findMany({ orderBy: { sortOrder: 'asc' } }),
  ]);
  return (
    <div className="space-y-6"><h1 className="text-3xl">New listing</h1>
      <ListingForm listing={null} cities={cities} areas={areas} categories={categories} eventTypes={eventTypes} defaultKind={first(sp.kind) === 'VENUE' ? 'VENUE' : 'VENDOR'} /></div>
  );
}
