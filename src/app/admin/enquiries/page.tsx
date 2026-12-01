import Link from 'next/link';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { setEnquiryStatusAction } from '@/app/admin/actions';
import { first, formatDate, formatDateTime, formatINR, telLink, whatsappLink } from '@/lib/utils';

export const metadata = { title: 'Enquiries' };
const STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'CONFIRMED', 'CLOSED', 'SPAM'] as const;

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === first(sp.status));
  const type = (['LISTING', 'PLAN', 'GENERAL'] as const).find((s) => s === first(sp.type));
  const where: Prisma.EnquiryWhereInput = { ...(status ? { status } : {}), ...(type ? { type } : {}) };
  const [items, counts] = await Promise.all([
    db.enquiry.findMany({ where, orderBy: { createdAt: 'desc' }, take: 100, include: { listing: { select: { name: true, contactPhone: true, whatsapp: true } }, eventType: { select: { name: true } } } }),
    db.enquiry.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Enquiries</h1><a href="/admin/export?type=enquiries" className="btn-outline btn btn-sm">Export CSV</a></div>
      {sp.saved && <p role="status" className="rounded-xl bg-peacock-50 p-3 text-sm font-medium text-peacock-700">Enquiry updated.</p>}
      <nav aria-label="Filters" className="flex flex-wrap gap-2">
        <Link href="/admin/enquiries" className={`chip ${!status && !type ? '!border-peacock-600 !text-peacock-700' : ''}`}>All</Link>
        {STATUSES.map((s) => <Link key={s} href={`/admin/enquiries?status=${s}`} className={`chip ${status === s ? '!border-peacock-600 !text-peacock-700' : ''}`}>{s} ({counts.find((c) => c.status === s)?._count._all ?? 0})</Link>)}
        <span className="mx-1 text-ink-mute">|</span>
        {(['LISTING', 'PLAN', 'GENERAL'] as const).map((t) => <Link key={t} href={`/admin/enquiries?type=${t}`} className={`chip ${type === t ? '!border-peacock-600 !text-peacock-700' : ''}`}>{t === 'LISTING' ? 'Vendor / hall' : t === 'PLAN' ? 'Plan requests' : 'General'}</Link>)}
      </nav>
      {items.length === 0 && <div className="card p-8 text-center text-ink-soft">No enquiries here.</div>}
      <ul className="space-y-4">
        {items.map((e) => {
          const wa = whatsappLink(e.phone, `Hi ${e.name}, this is ${process.env.NEXT_PUBLIC_SITE_NAME ?? 'the team'} about your enquiry${e.listing ? ` for ${e.listing.name}` : ''}.`);
          return (
            <li key={e.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><h2 className="font-sans text-lg font-bold">{e.name} <span className="font-normal text-ink-mute">· {e.phone}{e.email ? ` · ${e.email}` : ''}</span></h2>
                  <p className="text-sm text-ink-soft">{e.type === 'LISTING' ? `For: ${e.listing?.name ?? 'removed listing'}` : e.type === 'PLAN' ? 'Plan request' : 'General enquiry'} · {formatDateTime(e.createdAt)}</p></div>
                <span className="chip">{e.status}</span>
              </div>
              <p className="mt-2 text-sm text-ink-soft">{[e.eventType?.name, e.eventDate && formatDate(e.eventDate), e.guestCount && `${e.guestCount} guests`, e.budget && `budget ${formatINR(e.budget)}`, e.cityText].filter(Boolean).join(' · ') || 'No event details'}</p>
              {e.message && <p className="mt-2 whitespace-pre-line rounded-xl bg-paper p-3 text-sm text-ink-soft">{e.message}</p>}
              <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
                <div className="flex gap-2">{telLink(e.phone) && <a className="btn-outline btn btn-sm" href={telLink(e.phone)!}>Call</a>}{wa && <a className="btn-outline btn btn-sm" target="_blank" rel="noopener noreferrer" href={wa}>WhatsApp</a>}</div>
                <form action={setEnquiryStatusAction} className="flex flex-1 flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={e.id} /><input type="hidden" name="filter" value={status ?? ''} />
                  <label className="text-xs text-ink-mute">Status<select name="status" defaultValue={e.status} className="field !py-1.5 mt-1">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
                  <label className="min-w-48 flex-1 text-xs text-ink-mute">Notes<input name="adminNotes" defaultValue={e.adminNotes ?? ''} className="field !py-1.5 mt-1" /></label>
                  <button className="btn-primary btn btn-sm">Update</button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
