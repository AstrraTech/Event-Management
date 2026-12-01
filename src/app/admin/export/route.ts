import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const esc = (v: unknown) => {
  let s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // neutralise spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};
const csv = (rows: Array<Record<string, unknown>>) => (rows.length ? [Object.keys(rows[0]).join(','), ...rows.map((r) => Object.values(r).map(esc).join(','))].join('\n') : 'no data');

export async function GET(req: Request) {
  if (!(await getAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const type = new URL(req.url).searchParams.get('type');
  let rows: Array<Record<string, unknown>> = [];
  if (type === 'enquiries') {
    rows = (await db.enquiry.findMany({ orderBy: { createdAt: 'desc' }, include: { listing: { select: { name: true } }, eventType: { select: { name: true } } } })).map((e) => ({ created: e.createdAt, type: e.type, status: e.status, name: e.name, phone: e.phone, email: e.email, listing: e.listing?.name, event: e.eventType?.name, eventDate: e.eventDate, guests: e.guestCount, budget: e.budget, message: e.message, notes: e.adminNotes }));
  } else if (type === 'listings') {
    rows = (await db.listing.findMany({ orderBy: { createdAt: 'desc' }, include: { city: true, area: true, category: true } })).map((l) => ({ name: l.name, kind: l.kind, category: l.category.name, city: l.city.name, area: l.area?.name, status: l.status, verification: l.verificationStatus, sample: l.isSample, featured: l.isFeatured, phone: l.contactPhone, views: l.viewCount, created: l.createdAt }));
  } else if (type === 'applications') {
    rows = (await db.vendorApplication.findMany({ orderBy: { submittedAt: 'desc' } })).map((a) => ({ submitted: a.submittedAt, source: a.source, status: a.status, business: a.businessName, owner: a.ownerName, phone: a.phone, email: a.email, city: a.cityText, area: a.areaText, category: a.categoryText }));
  } else return NextResponse.json({ error: 'Unknown export type' }, { status: 400 });
  return new NextResponse(csv(rows), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${type}-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'no-store' } });
}
