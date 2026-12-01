import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { deleteListingAction } from '@/app/admin/actions';
import { ConfirmButton, ListingForm } from '@/components/admin/AdminForms';
import { listingHref } from '@/components/ListingCard';
import { first, formatDateTime } from '@/lib/utils';

export const metadata = { title: 'Edit listing' };

export default async function EditListing({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [listing, cities, areas, categories, eventTypes, logs] = await Promise.all([
    db.listing.findUnique({ where: { id }, include: { venue: true, eventTypes: { select: { id: true } }, _count: { select: { enquiries: true } } } }),
    db.city.findMany({ orderBy: [{ isActive: 'desc' }, { name: 'asc' }] }), db.area.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, cityId: true } }),
    db.category.findMany({ orderBy: { sortOrder: 'asc' } }), db.eventType.findMany({ orderBy: { sortOrder: 'asc' } }),
    db.activityLog.findMany({ where: { listingId: id }, orderBy: { createdAt: 'desc' }, take: 10 }),
  ]);
  if (!listing) notFound();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><Link href="/admin/listings" className="text-sm text-peacock-700 hover:underline">← All listings</Link><h1 className="mt-1 text-3xl">{listing.name}</h1><p className="text-sm text-ink-soft">{listing._count.enquiries} enquiries · {listing.viewCount} views{listing.status === 'APPROVED' && <> · <Link className="text-peacock-700 underline" href={listingHref(listing)} target="_blank">View public page</Link></>}</p></div>
        <form action={deleteListingAction}><input type="hidden" name="id" value={listing.id} /><ConfirmButton message="Delete this listing permanently? Enquiries keep their data but lose the link.">Delete</ConfirmButton></form>
      </div>
      {first(sp.saved) && <p role="status" className="rounded-xl bg-peacock-50 p-3 text-sm font-medium text-peacock-700">Saved.</p>}
      <ListingForm listing={listing} cities={cities} areas={areas} categories={categories} eventTypes={eventTypes} />
      {logs.length > 0 && <section className="card p-5"><h2 className="mb-2 font-sans text-base font-bold">History</h2><ul className="space-y-1 text-sm text-ink-soft">{logs.map((x) => <li key={x.id}>{formatDateTime(x.createdAt)} — {x.actor} {x.action}{x.detail ? ` (${x.detail})` : ''}</li>)}</ul></section>}
    </div>
  );
}
