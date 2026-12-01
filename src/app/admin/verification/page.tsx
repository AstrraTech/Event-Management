import Link from 'next/link';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { quickVerifyAction } from '@/app/admin/actions';
import { ALL_CHECKS, CHECK_LABELS } from '@/lib/verification';
import { VerificationBadge } from '@/components/Badges';
import { first } from '@/lib/utils';

export const metadata = { title: 'Verification queue' };

export default async function VerificationQueue({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const showAll = first(sp.all) === '1';
  const items = await db.listing.findMany({
    where: { status: { not: 'ARCHIVED' }, isSample: false, ...(showAll ? {} : { verificationStatus: { notIn: ['VERIFIED', 'REJECTED'] } }) },
    orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }], take: 60, include: { city: true, area: true, category: true },
  });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl">Verification queue</h1><p className="mt-1 text-sm text-ink-soft">“Verified” is only allowed once contact, owner, location and photos are all ticked. Sample listings are excluded.</p></div>
        <Link className="btn-outline btn btn-sm" href={showAll ? '/admin/verification' : '/admin/verification?all=1'}>{showAll ? 'Show only pending' : 'Show all'}</Link></div>
      {sp.saved && <p role="status" className="rounded-xl bg-peacock-50 p-3 text-sm font-medium text-peacock-700">Verification updated.</p>}
      {sp.error && <p role="alert" className="rounded-xl bg-bloom-50 p-3 text-sm font-medium text-bloom-600">{first(sp.error)}</p>}
      {items.length === 0 && <div className="card p-8 text-center text-ink-soft">Nothing waiting for verification.</div>}
      <ul className="space-y-4">
        {items.map((l) => (
          <li key={l.id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><Link href={`/admin/listings/${l.id}`} className="font-sans text-lg font-bold hover:text-peacock-700">{l.name}</Link><p className="text-sm text-ink-soft">{l.category.name} · {[l.area?.name, l.city.name].filter(Boolean).join(', ')} · {l.contactPhone ?? 'no phone'} · {l.status.replace('_', ' ')}</p></div><VerificationBadge l={l} /></div>
            <form action={quickVerifyAction} className="mt-4 space-y-3">
              <input type="hidden" name="id" value={l.id} />
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{ALL_CHECKS.map((k) => (
                <label key={k} className="flex items-start gap-2 rounded-xl bg-paper p-2.5 text-xs"><input type="checkbox" name={k} defaultChecked={l[k]} className="mt-0.5 h-4 w-4 accent-peacock-600" /><span className="font-semibold">{CHECK_LABELS[k].label}</span></label>
              ))}</div>
              <div className="flex flex-wrap items-end gap-3">
                <label className="text-xs text-ink-mute">Status<select name="verificationStatus" defaultValue={l.verificationStatus === 'IN_PROGRESS' || l.verificationStatus === 'REJECTED' ? l.verificationStatus : 'AUTO'} className="field !py-1.5 mt-1"><option value="AUTO">Auto (from ticks)</option><option value="IN_PROGRESS">In progress</option><option value="REJECTED">Rejected</option></select></label>
                <label className="min-w-56 flex-1 text-xs text-ink-mute">Internal notes<input name="verificationNotes" defaultValue={l.verificationNotes ?? ''} className="field !py-1.5 mt-1" placeholder="Who you spoke to, what you checked…" /></label>
                <button className="btn-primary btn btn-sm">Save</button>
              </div>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
