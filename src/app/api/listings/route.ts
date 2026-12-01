import { NextResponse } from 'next/server';
import { parseSearchParams, searchListings } from '@/lib/queries';

export const dynamic = 'force-dynamic';

/** Public read-only JSON search (approved listings only; internal notes and verification notes are never exposed). */
export async function GET(req: Request) {
  const sp = Object.fromEntries(new URL(req.url).searchParams.entries());
  const r = await searchListings(parseSearchParams(sp));
  return NextResponse.json({
    ok: true, total: r.total, page: r.page, pages: r.pages,
    items: r.items.map((l) => ({
      id: l.id, kind: l.kind, name: l.name, slug: l.slug, category: l.category.name, city: l.city.name, area: l.area?.name ?? null,
      priceMin: l.priceMin, priceMax: l.priceMax, priceUnit: l.priceUnit, verificationStatus: l.verificationStatus, isSample: l.isSample,
      capacityMax: l.venue?.capacityMax ?? null, url: `/${l.kind === 'VENUE' ? 'venues' : 'vendors'}/${l.slug}`,
    })),
  });
}
