import { db } from '@/lib/db';
import { planSchema } from '@/lib/validation';
import { guardedJson, jsonError, jsonOk } from '@/lib/http';
import { BUDGET_WEIGHTS, type PlanItem } from '@/lib/plan';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const g = await guardedJson(req, planSchema, { name: 'plan', limit: 30, windowMs: 10 * 60_000 });
  if ('error' in g) return g.error;
  const d = g.data;

  const [eventType, city] = await Promise.all([
    db.eventType.findFirst({ where: { id: d.eventTypeId, isActive: true }, include: { categories: { include: { category: true }, orderBy: { priority: 'asc' } } } }),
    db.city.findFirst({ where: { id: d.cityId, isActive: true } }),
  ]);
  if (!eventType) return jsonError('Unknown event type.', 422, { eventTypeId: 'Choose an event type' });
  if (!city) return jsonError('This city is not live yet.', 422, { cityId: 'Choose an available city' });

  const area = d.areaSlug ? await db.area.findFirst({ where: { cityId: city.id, slug: d.areaSlug }, select: { id: true } }) : null;
  const counts = await db.listing.groupBy({
    by: ['categoryId'],
    where: { status: 'APPROVED', cityId: city.id, ...(area ? { areaId: area.id } : {}) },
    _count: { _all: true },
  });
  const countMap = new Map(counts.map((c) => [c.categoryId, c._count._all]));

  const checklist: PlanItem[] = eventType.categories
    .filter((ec) => ec.category.isActive)
    .map((ec) => ({
      categoryId: ec.categoryId, slug: ec.category.slug, name: ec.category.name, icon: ec.category.icon, isVenue: ec.category.isVenue,
      essential: ec.essential, weight: BUDGET_WEIGHTS[ec.category.slug] ?? 3, count: countMap.get(ec.categoryId) ?? 0,
    }));

  await db.planRequest.create({
    data: { eventTypeId: eventType.id, cityId: city.id, guestCount: d.guestCount, budget: d.budget, checklist: checklist.map((c) => c.slug) },
  });

  return jsonOk({ eventType: { id: eventType.id, name: eventType.name, slug: eventType.slug }, city: { name: city.name, slug: city.slug }, checklist });
}
