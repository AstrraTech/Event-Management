import Link from 'next/link';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { formatDateTime } from '@/lib/utils';

export const metadata = { title: 'Dashboard' };

export default async function AdminDashboard() {
  await requireAdmin();
  const [byStatus, byVerif, newApps, newEnq, enqTotal, cities, recentEnq, recentApps, logs, queue] = await Promise.all([
    db.listing.groupBy({ by: ['status'], _count: { _all: true } }),
    db.listing.groupBy({ by: ['verificationStatus'], where: { status: { not: 'ARCHIVED' } }, _count: { _all: true } }),
    db.vendorApplication.count({ where: { status: 'NEW' } }),
    db.enquiry.count({ where: { status: 'NEW' } }),
    db.enquiry.count(),
    db.city.count({ where: { isActive: true } }),
    db.enquiry.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: { listing: { select: { name: true } } } }),
    db.vendorApplication.findMany({ orderBy: { submittedAt: 'desc' }, take: 5 }),
    db.activityLog.findMany({ orderBy: { createdAt: 'desc' }, take: 6, include: { listing: { select: { name: true } } } }),
    db.listing.count({ where: { status: { in: ['PENDING_REVIEW', 'APPROVED'] }, verificationStatus: { notIn: ['VERIFIED', 'REJECTED'] }, isSample: false } }),
  ]);
  const st = (k: string) => byStatus.find((x) => x.status === k)?._count._all ?? 0;
  const vf = (k: string) => byVerif.find((x) => x.verificationStatus === k)?._count._all ?? 0;
  const cards = [
    ['New applications', newApps, '/admin/applications?status=NEW'], ['New enquiries', newEnq, '/admin/enquiries?status=NEW'], ['Awaiting verification', queue, '/admin/verification'],
    ['Approved listings', st('APPROVED'), '/admin/listings?status=APPROVED'], ['Pending review', st('PENDING_REVIEW'), '/admin/listings?status=PENDING_REVIEW'], ['Drafts', st('DRAFT'), '/admin/listings?status=DRAFT'],
    ['Verified', vf('VERIFIED'), '/admin/listings?verification=VERIFIED'], ['All enquiries', enqTotal, '/admin/enquiries'], ['Live cities', cities, '/admin/locations'],
  ] as const;
  return (
    <div className="space-y-8">
      <h1 className="text-3xl">Dashboard</h1>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">{cards.map(([l, n, h]) => (
        <li key={l}><Link href={h} className="card block p-4 hover:shadow-lift"><p className="font-display text-3xl text-peacock-700">{n}</p><p className="text-sm text-ink-soft">{l}</p></Link></li>
      ))}</ul>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5"><div className="mb-3 flex items-center justify-between"><h2 className="font-sans text-base font-bold">Latest enquiries</h2><Link className="text-sm text-peacock-700 hover:underline" href="/admin/enquiries">All</Link></div>
          {recentEnq.length ? <ul className="divide-y divide-line">{recentEnq.map((e) => <li key={e.id} className="py-2.5 text-sm"><span className="font-semibold">{e.name}</span> <span className="text-ink-mute">· {e.phone}</span><br /><span className="text-ink-soft">{e.listing?.name ?? (e.type === 'PLAN' ? 'Plan request' : 'General')} · {formatDateTime(e.createdAt)} · {e.status}</span></li>)}</ul> : <p className="text-sm text-ink-mute">No enquiries yet.</p>}</section>
        <section className="card p-5"><div className="mb-3 flex items-center justify-between"><h2 className="font-sans text-base font-bold">Latest applications</h2><Link className="text-sm text-peacock-700 hover:underline" href="/admin/applications">All</Link></div>
          {recentApps.length ? <ul className="divide-y divide-line">{recentApps.map((a) => <li key={a.id} className="py-2.5 text-sm"><span className="font-semibold">{a.businessName}</span><br /><span className="text-ink-soft">{a.categoryText ?? '—'} · {formatDateTime(a.submittedAt)} · {a.status}</span></li>)}</ul> : <p className="text-sm text-ink-mute">No applications yet.</p>}</section>
      </div>
      <section className="card p-5"><h2 className="mb-3 font-sans text-base font-bold">Recent activity</h2>
        {logs.length ? <ul className="space-y-1.5 text-sm text-ink-soft">{logs.map((x) => <li key={x.id}>{formatDateTime(x.createdAt)} — <strong className="text-ink">{x.actor}</strong> {x.action}{x.listing ? ` · ${x.listing.name}` : ''}{x.detail ? ` (${x.detail})` : ''}</li>)}</ul> : <p className="text-sm text-ink-mute">Nothing yet.</p>}</section>
      <section className="card p-5 text-sm text-ink-soft"><h2 className="mb-2 font-sans text-base font-bold text-ink">Reports</h2><div className="flex flex-wrap gap-2">{['enquiries', 'listings', 'applications'].map((t) => <a key={t} className="btn-outline btn btn-sm" href={`/admin/export?type=${t}`}>Export {t} (CSV)</a>)}</div></section>
    </div>
  );
}
