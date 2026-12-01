import Link from 'next/link';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { createListingFromApplicationAction, setApplicationStatusAction } from '@/app/admin/actions';
import { ImportSheetButton } from '@/components/admin/AdminForms';
import { formatDateTime, first } from '@/lib/utils';

export const metadata = { title: 'Vendor applications' };
const STATUSES = ['NEW', 'IN_REVIEW', 'NEEDS_INFO', 'APPROVED', 'REJECTED'] as const;

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === first(sp.status));
  const apps = await db.vendorApplication.findMany({ where: status ? { status } : {}, orderBy: { submittedAt: 'desc' }, take: 100 });
  const counts = await db.vendorApplication.groupBy({ by: ['status'], _count: { _all: true } });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-3xl">Vendor applications</h1><p className="mt-1 text-sm text-ink-soft">From the Google Form / Sheet and the on-site form. Review, then create a draft listing and verify it.</p></div>
        <ImportSheetButton configured={!!process.env.GOOGLE_SHEET_CSV_URL} />
      </div>
      {sp.saved && <p role="status" className="rounded-xl bg-peacock-50 p-3 text-sm font-medium text-peacock-700">Saved.</p>}
      <nav aria-label="Status filter" className="flex flex-wrap gap-2">
        <Link href="/admin/applications" className={`chip ${!status ? '!border-peacock-600 !text-peacock-700' : ''}`}>All</Link>
        {STATUSES.map((s) => <Link key={s} href={`/admin/applications?status=${s}`} className={`chip ${status === s ? '!border-peacock-600 !text-peacock-700' : ''}`}>{s.replace('_', ' ')} ({counts.find((c) => c.status === s)?._count._all ?? 0})</Link>)}
      </nav>
      {apps.length === 0 && <div className="card p-8 text-center text-ink-soft">No applications {status ? 'with this status' : 'yet'}.</div>}
      <ul className="space-y-4">
        {apps.map((a) => (
          <li key={a.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="font-sans text-lg font-bold">{a.businessName}</h2><p className="text-sm text-ink-soft">{a.categoryText ?? '—'} · {[a.areaText, a.cityText].filter(Boolean).join(', ') || '—'} · {formatDateTime(a.submittedAt)} · {a.source.replace('_', ' ').toLowerCase()}</p></div>
              <span className="chip">{a.status.replace('_', ' ')}</span>
            </div>
            <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {[['Owner', a.ownerName], ['Phone', a.phone], ['WhatsApp', a.whatsapp], ['Email', a.email], ['Price', a.priceRange], ['Address', a.address]].map(([k, v]) => v ? <div key={k as string}><dt className="inline text-ink-mute">{k}: </dt><dd className="inline font-medium">{v}</dd></div> : null)}
            </dl>
            {(a.mapsUrl || a.photoLinks.length > 0 || a.socialLinks) && (
              <p className="mt-2 flex flex-wrap gap-3 text-sm">
                {a.mapsUrl && /^https?:/.test(a.mapsUrl) && <a className="text-peacock-700 underline" href={a.mapsUrl} target="_blank" rel="noopener noreferrer">Map link</a>}
                {a.photoLinks.map((u, i) => /^https?:/.test(u) ? <a key={u} className="text-peacock-700 underline" href={u} target="_blank" rel="noopener noreferrer">Photo {i + 1}</a> : null)}
                {a.socialLinks && <span className="text-ink-soft">Social: {a.socialLinks}</span>}
              </p>
            )}
            {(a.proofsNotes || a.details) && <p className="mt-2 text-sm text-ink-soft">{a.proofsNotes && <>Proofs: {a.proofsNotes}. </>}{a.details}</p>}
            <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
              <form action={setApplicationStatusAction} className="flex flex-1 flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={a.id} />
                <label className="text-xs text-ink-mute">Status<select name="status" defaultValue={a.status} className="field !py-1.5 mt-1">{STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></label>
                <label className="min-w-48 flex-1 text-xs text-ink-mute">Review note<input name="reviewNote" defaultValue={a.reviewNote ?? ''} className="field !py-1.5 mt-1" /></label>
                <button className="btn-outline btn btn-sm">Update</button>
              </form>
              {a.listingId
                ? <Link href={`/admin/listings/${a.listingId}`} className="btn-primary btn btn-sm">Open listing</Link>
                : <form action={createListingFromApplicationAction}><input type="hidden" name="id" value={a.id} /><button className="btn-primary btn btn-sm">Create draft listing</button></form>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
