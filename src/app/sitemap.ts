import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';
import { site } from '@/config/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = (p: string) => `${site.url}${p}`;
  const staticPages = ['', '/venues', '/services', '/cities', '/plan', '/list-your-business', '/about', '/contact', '/privacy', '/terms', '/explore'].map((p) => ({ url: u(p), changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.7 }));
  try {
    const [cities, areas, cats, events, listings] = await Promise.all([
      db.city.findMany({ where: { isActive: true }, select: { slug: true } }),
      db.area.findMany({ where: { isActive: true, city: { isActive: true } }, select: { slug: true, city: { select: { slug: true } } } }),
      db.category.findMany({ where: { isActive: true }, select: { slug: true, isVenue: true } }),
      db.eventType.findMany({ where: { isActive: true }, select: { slug: true } }),
      db.listing.findMany({ where: { status: 'APPROVED' }, select: { slug: true, kind: true, updatedAt: true } }),
    ]);
    return [
      ...staticPages,
      ...cities.flatMap((c) => [{ url: u(`/cities/${c.slug}`), priority: 0.8 }, ...cats.filter((k) => !k.isVenue).map((k) => ({ url: u(`/cities/${c.slug}/category/${k.slug}`), priority: 0.6 }))]),
      ...areas.map((a) => ({ url: u(`/cities/${a.city.slug}/area/${a.slug}`), priority: 0.6 })),
      ...cats.filter((k) => !k.isVenue).map((k) => ({ url: u(`/services/${k.slug}`), priority: 0.6 })),
      ...events.map((e) => ({ url: u(`/events/${e.slug}`), priority: 0.6 })),
      ...listings.map((l) => ({ url: u(`/${l.kind === 'VENUE' ? 'venues' : 'vendors'}/${l.slug}`), lastModified: l.updatedAt, priority: 0.7 })),
    ];
  } catch {
    return staticPages;
  }
}
