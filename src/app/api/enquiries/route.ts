import { db } from '@/lib/db';
import { enquirySchema } from '@/lib/validation';
import { guardedJson, hashIp, jsonError, jsonOk } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const g = await guardedJson(req, enquirySchema, { name: 'enquiry', limit: 8, windowMs: 10 * 60_000 });
  if ('error' in g) return g.error;
  const d = g.data;

  let type = d.type;
  if (d.listingId) {
    const listing = await db.listing.findFirst({ where: { id: d.listingId, status: 'APPROVED' }, select: { id: true } });
    if (!listing) return jsonError('This listing is no longer available.', 404);
    type = 'LISTING';
  } else if (type === 'LISTING') type = 'GENERAL';

  if (d.eventTypeId) {
    const ev = await db.eventType.findUnique({ where: { id: d.eventTypeId }, select: { id: true } });
    if (!ev) return jsonError('Unknown event type.', 422, { eventTypeId: 'Choose a valid event type' });
  }

  const enquiry = await db.enquiry.create({
    data: {
      type, listingId: d.listingId, eventTypeId: d.eventTypeId, name: d.name, phone: d.phone, email: d.email,
      eventDate: d.eventDate ? new Date(d.eventDate + 'T00:00:00') : undefined, guestCount: d.guestCount, budget: d.budget,
      cityText: d.cityText, message: d.message, ipHash: hashIp(g.ip),
    },
    select: { id: true },
  });
  return jsonOk({ id: enquiry.id }, 201);
}
