import { cache } from 'react';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { PAGE_SIZE } from '@/config/site';

export const listingCardInclude = {
  city: { select: { name: true, slug: true } },
  area: { select: { name: true, slug: true } },
  category: { select: { name: true, slug: true, icon: true } },
  venue: true,
} satisfies Prisma.ListingInclude;
export type ListingCardData = Prisma.ListingGetPayload<{ include: typeof listingCardInclude }>;

export const listingDetailInclude = {
  city: true,
  area: true,
  category: true,
  venue: true,
  eventTypes: { orderBy: { sortOrder: 'asc' } },
  reviews: { where: { status: 'APPROVED' }, orderBy: { createdAt: 'desc' }, take: 20 },
} satisfies Prisma.ListingInclude;
export type ListingDetailData = Prisma.ListingGetPayload<{ include: typeof listingDetailInclude }>;

export type SearchParams = {
  kind?: 'VENUE' | 'VENDOR';
  q?: string;
  city?: string;
  area?: string;
  category?: string;
  event?: string;
  budgetMin?: number;
  budgetMax?: number;
  guests?: number;
  ac?: 'AC' | 'NON_AC';
  parking?: boolean;
  rooms?: boolean;
  catering?: boolean;
  verifiedOnly?: boolean;
  sort?: 'featured' | 'newest' | 'price_asc' | 'price_desc' | 'capacity';
  page?: number;
};

export function buildWhere(p: SearchParams): Prisma.ListingWhereInput {
  const and: Prisma.ListingWhereInput[] = [{ status: 'APPROVED' }];
  if (p.kind) and.push({ kind: p.kind });
  if (p.city) and.push({ city: { slug: p.city } });
  if (p.area) and.push({ area: { slug: p.area } });
  if (p.category) and.push({ category: { slug: p.category } });
  if (p.event) and.push({ eventTypes: { some: { slug: p.event } } });
  if (p.q) {
    const q = p.q.trim();
    and.push({
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { tagline: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { services: { has: q } },
        { area: { name: { contains: q, mode: 'insensitive' } } },
        { category: { name: { contains: q, mode: 'insensitive' } } },
      ],
    });
  }
  // Budget overlap — listings with no price ("on request") are kept so nothing relevant disappears.
  if (p.budgetMax != null) and.push({ OR: [{ priceMin: null }, { priceMin: { lte: p.budgetMax } }] });
  if (p.budgetMin != null)
    and.push({ OR: [{ priceMin: null }, { priceMax: { gte: p.budgetMin } }, { priceMax: null, priceMin: { gte: p.budgetMin } }] });
  const venue: Prisma.VenueDetailsWhereInput = {};
  if (p.guests) venue.capacityMax = { gte: p.guests };
  if (p.ac) venue.acType = { in: [p.ac, 'BOTH'] };
  if (p.parking) venue.hasParking = true;
  if (p.rooms) venue.hasRooms = true;
  if (p.catering) venue.cateringPolicy = { not: 'NOT_AVAILABLE' };
  if (Object.keys(venue).length) and.push({ venue: { is: venue } });
  if (p.verifiedOnly) and.push({ verificationStatus: 'VERIFIED' });
  return { AND: and };
}

function buildOrder(sort: SearchParams['sort']): Prisma.ListingOrderByWithRelationInput[] {
  switch (sort) {
    case 'newest': return [{ publishedAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }];
    case 'price_asc': return [{ priceMin: { sort: 'asc', nulls: 'last' } }, { name: 'asc' }];
    case 'price_desc': return [{ priceMin: { sort: 'desc', nulls: 'last' } }, { name: 'asc' }];
    case 'capacity': return [{ venue: { capacityMax: { sort: 'desc', nulls: 'last' } } }, { name: 'asc' }];
    default: return [{ isFeatured: 'desc' }, { verifiedAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }];
  }
}

export async function searchListings(p: SearchParams) {
  const page = Math.max(1, p.page ?? 1);
  const where = buildWhere(p);
  const [items, total] = await Promise.all([
    db.listing.findMany({ where, include: listingCardInclude, orderBy: buildOrder(p.sort), skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    db.listing.count({ where }),
  ]);
  return { items, total, page, pageSize: PAGE_SIZE, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export const getActiveCities = cache(() => db.city.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }));
export const getAllCities = cache(() => db.city.findMany({ orderBy: [{ isActive: 'desc' }, { sortOrder: 'asc' }, { name: 'asc' }] }));
export const getEventTypes = cache(() => db.eventType.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }));
export const getCategories = cache(() => db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }));
export const getServiceCategories = cache(() => db.category.findMany({ where: { isActive: true, isVenue: false }, orderBy: { sortOrder: 'asc' } }));
export const getVenueCategory = cache(() => db.category.findFirst({ where: { isVenue: true } }));

export const getCityBySlug = cache((slug: string) =>
  db.city.findUnique({ where: { slug }, include: { areas: { where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] } } }),
);

export async function getAreasForCity(citySlug: string) {
  return db.area.findMany({ where: { isActive: true, city: { slug: citySlug } }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], select: { id: true, name: true, slug: true } });
}

export async function getPublicListing(slug: string, kind?: 'VENUE' | 'VENDOR') {
  return db.listing.findFirst({ where: { slug, status: 'APPROVED', ...(kind ? { kind } : {}) }, include: listingDetailInclude });
}

export async function getRelatedListings(l: { id: string; kind: 'VENUE' | 'VENDOR'; cityId: string; categoryId: string; areaId: string | null }) {
  const base = { status: 'APPROVED' as const, id: { not: l.id }, cityId: l.cityId, categoryId: l.categoryId };
  const sameArea = l.areaId ? await db.listing.findMany({ where: { ...base, areaId: l.areaId }, include: listingCardInclude, take: 3 }) : [];
  if (sameArea.length >= 3) return sameArea;
  const rest = await db.listing.findMany({ where: { ...base, id: { notIn: [l.id, ...sameArea.map((x) => x.id)] } }, include: listingCardInclude, take: 3 - sameArea.length });
  return [...sameArea, ...rest];
}

/** Count of approved listings grouped by category (optionally for one city/area). */
export async function categoryCounts(filter: { city?: string; area?: string } = {}) {
  const rows = await db.listing.groupBy({
    by: ['categoryId'],
    where: { status: 'APPROVED', ...(filter.city ? { city: { slug: filter.city } } : {}), ...(filter.area ? { area: { slug: filter.area } } : {}) },
    _count: { _all: true },
  });
  return new Map(rows.map((r) => [r.categoryId, r._count._all]));
}

export async function areaCounts(cityId: string) {
  const rows = await db.listing.groupBy({ by: ['areaId'], where: { status: 'APPROVED', cityId, areaId: { not: null } }, _count: { _all: true } });
  return new Map(rows.map((r) => [r.areaId as string, r._count._all]));
}

export async function countApproved() {
  return db.listing.count({ where: { status: 'APPROVED' } });
}

/** Parse the URL query string into typed search params (used by /venues and /services pages). */
export function parseSearchParams(raw: Record<string, string | string[] | undefined>, kind?: 'VENUE' | 'VENDOR'): SearchParams {
  const g = (k: string) => (Array.isArray(raw[k]) ? (raw[k] as string[])[0] : (raw[k] as string | undefined)) || undefined;
  const num = (k: string) => {
    const v = g(k);
    const n = v ? Number(v) : NaN;
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
  };
  const sort = g('sort');
  return {
    kind,
    q: g('q')?.slice(0, 80),
    city: g('city'),
    area: g('area'),
    category: g('category'),
    event: g('event'),
    budgetMin: num('budgetMin'),
    budgetMax: num('budgetMax'),
    guests: num('guests'),
    ac: g('ac') === 'AC' || g('ac') === 'NON_AC' ? (g('ac') as 'AC' | 'NON_AC') : undefined,
    parking: g('parking') === '1',
    rooms: g('rooms') === '1',
    catering: g('catering') === '1',
    verifiedOnly: g('verified') === '1',
    sort: ['featured', 'newest', 'price_asc', 'price_desc', 'capacity'].includes(sort ?? '') ? (sort as SearchParams['sort']) : undefined,
    page: num('page') || 1,
  };
}
