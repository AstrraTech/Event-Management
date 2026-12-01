// Pure helpers shared by the API and the Plan wizard (no server imports).
export const BUDGET_WEIGHTS: Record<string, number> = {
  'function-halls': 30, catering: 30, decoration: 10, 'photography-videography': 8, 'makeup-artists': 4, 'bridal-groom-services': 4,
  'dj-sound': 4, florists: 3, lighting: 3, 'tent-furniture': 3, 'travel-transport': 4, 'hotels-accommodation': 5, 'cakes-desserts': 2,
  'invitation-printing': 2, 'anchors-entertainment': 2, 'event-planners': 5, 'mehendi-artists': 2, 'pandit-ritual-services': 2,
  'band-dhol-baraat': 2, 'return-gifts': 2,
};

export type PlanItem = { categoryId: string; slug: string; name: string; icon: string; isVenue: boolean; essential: boolean; weight: number; count: number };

/** Indicative split of a total budget over the ticked checklist items. Rounded to the nearest ₹1,000. */
export function splitBudget(items: Array<Pick<PlanItem, 'slug' | 'weight'>>, total: number) {
  const sum = items.reduce((a, i) => a + i.weight, 0);
  const out: Record<string, number> = {};
  if (!sum || !total) return out;
  for (const i of items) out[i.slug] = Math.max(1000, Math.round(((total * i.weight) / sum) / 1000) * 1000);
  return out;
}
