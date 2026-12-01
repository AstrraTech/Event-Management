import { db } from '@/lib/db';
import { vendorApplicationSchema } from '@/lib/validation';
import { guardedJson, jsonOk } from '@/lib/http';
import { forwardToSheet } from '@/lib/sheets';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const g = await guardedJson(req, vendorApplicationSchema, { name: 'vendor-app', limit: 4, windowMs: 60 * 60_000 });
  if ('error' in g) return g.error;
  const d = g.data;
  const photoLinks = (d.photoLinks ?? '').split(/[\s,;]+/).filter((u) => /^https?:\/\//i.test(u)).slice(0, 20);

  const app = await db.vendorApplication.create({
    data: {
      source: 'WEBSITE_FORM', businessName: d.businessName, ownerName: d.ownerName, phone: d.phone, whatsapp: d.whatsapp, email: d.email,
      cityText: d.city, areaText: d.area, address: d.address, mapsUrl: d.mapsUrl, categoryText: d.category, priceRange: d.priceRange,
      photoLinks, socialLinks: d.socialLinks, proofsNotes: d.proofsNotes, details: d.details,
      rawData: JSON.parse(JSON.stringify({ ...d, consent: true, website: undefined })),
    },
    select: { id: true },
  });
  // Best effort: also append to the Google Sheet so one sheet holds every application.
  const sheet = await forwardToSheet({ id: app.id, submittedAt: new Date().toISOString(), ...d, website: undefined, consent: undefined, source: 'website' });
  return jsonOk({ id: app.id, sheetSynced: sheet.sent }, 201);
}
