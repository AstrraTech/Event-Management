import Link from 'next/link';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { VerificationBadge } from '@/components/Badges';
import { first, formatDate } from '@/lib/utils';
import { listingHref } from '@/components/ListingCard';

export const metadata = { title: 'Listings' };
const STATUS = ['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'ARCHIVED'] as const;
const VERIF = ['UNVERIFIED', 'IN_PROGRESS', 'PARTIALLY_VERIFIED', 'VERIFIED', 'REJECTED'] as const;

export default async function AdminListings({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUS.find((s) => s === first(sp.status));
  const verification = VERIF.find((s) => s === first(sp.verification));
  const kind = first(sp.kind) === 'VENUE' ? 'VENUE' : first(sp.kind) === 'VENDOR' ? 'VENDOR' : undefined;
  const q = first(sp.q)?.trim();
  const where: Prisma.ListingWhereInput = { ...(status ? { status } : {}), ...(verification ? { verificationStatus: verification } : {}), ...(kind ? { kind } : {}), ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { contactPhone: { contains: q } }, { ownerName: { contains: q, mode: 'insensitive' } }] } : {}) };
  const [items, total] = await Promise.all([
    db.listing.findMany({ where, orderBy: { updatedAt: 'desc' }, take: 100, include: { city: true, area: true, category: true } }),
    db.listing.count({ where }),
  ]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Listings <span className="text-lg text-ink-mute">({total})</span></h1>
        <div className="flex gap-2"><Link href="/admin/listings/new?kind=VENUE" className="btn-primary btn btn-sm">+ Hall / venue</Link><Link href="/admin/listings/new?kind=VENDOR" className="btn-accent btn btn-sm">+ Vendor</Link></div></div>
      {sp.deleted && <p role="status" className="rounded-xl bg-peacock-50 p-3 text-sm font-medium text-peacock-700">Listing deleted.</p>}
      <form className="card flex flex-wrap items-end gap-3 p-4" method="get">
        <label className="text-xs text-ink-mute">Search<input name="q" defaultValue={q} className="field !py-1.5 mt-1" placeholder="Name, owner, phone" /></label>
        <label className="text-xs text-ink-mute">Type<select name="kind" defaultValue={kind ?? ''} className="field !py-1.5 mt-1"><option value="">All</option><option value="VENUE">Halls</option><option value="VENDOR">Vendors</option></select></label>
        <label className="text-xs text-ink-mute">Status<select name="status" defaultValue={status ?? ''} className="field !py-1.5 mt-1"><option value="">All</option>{STATUS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></label>
        <label className="text-xs text-ink-mute">Verification<select name="verification" defaultValue={verification ?? ''} className="field !py-1.5 mt-1"><option value="">All</option>{VERIF.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></label>
        <button className="btn-outline btn btn-sm">Filter</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line bg-paper text-xs text-ink-mute"><tr><th className="p-3 font-medium">Name</th><th className="p-3 font-medium">Category</th><th className="p-3 font-medium">Location</th><th className="p-3 font-medium">Status</th><th className="p-3 font-medium">Verification</th><th className="p-3 font-medium">Updated</th><th className="p-3" /></tr></thead>
          <tbody className="divide-y divide-line">
            {items.map((l) => (
              <tr key={l.id}>
                <td className="p-3 font-semibold">{l.name}{l.isSample && <span className="ml-2 rounded-full bg-bloom-50 px-2 py-0.5 text-[11px] text-bloom-600">sample</span>}{l.isFeatured && <span className="ml-1 rounded-full bg-marigold-100 px-2 py-0.5 text-[11px] text-marigold-600">featured</span>}</td>
                <td className="p-3 text-ink-soft">{l.category.name}</td><td className="p-3 text-ink-soft">{[l.area?.name, l.city.name].filter(Boolean).join(', ')}</td>
                <td className="p-3">{l.status.replace('_', ' ')}</td><td className="p-3"><VerificationBadge l={l} /></td><td className="p-3 text-ink-mute">{formatDate(l.updatedAt)}</td>
                <td className="whitespace-nowrap p-3 text-right"><Link className="font-semibold text-peacock-700 hover:underline" href={`/admin/listings/${l.id}`}>Edit</Link>{l.status === 'APPROVED' && <> · <Link className="text-peacock-700 hover:underline" href={listingHref(l)} target="_blank">View</Link></>}</td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-ink-mute">No listings match.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
