import Link from 'next/link';
import { db } from '@/lib/db';
import { FilterBar } from '@/components/FilterBar';
import { ListingGrid } from '@/components/ListingCard';
import { Pagination } from '@/components/Pagination';
import { EmptyState, JsonLd } from '@/components/Ui';
import { getActiveCities, getEventTypes, getServiceCategories, parseSearchParams, searchListings } from '@/lib/queries';
import { absoluteUrl } from '@/lib/utils';

type Raw = Record<string, string | string[] | undefined>;

/** Filter sidebar + results grid + pagination. Used by /venues, /services, category and city-category pages. */
export async function Directory({ mode, basePath, sp, fixed = {} }: { mode: 'venues' | 'services'; basePath: string; sp: Raw; fixed?: Record<string, string> }) {
  const merged: Raw = { ...sp, ...fixed };
  const params = parseSearchParams(merged, mode === 'venues' ? 'VENUE' : 'VENDOR');
  const [cities, eventTypes, categories, result, areaRows] = await Promise.all([
    getActiveCities(), getEventTypes(), mode === 'services' ? getServiceCategories() : Promise.resolve([]),
    searchListings(params),
    db.area.findMany({ where: { isActive: true, city: { isActive: true } }, select: { name: true, slug: true, city: { select: { slug: true } } }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
  ]);
  const areasByCity: Record<string, Array<{ slug: string; name: string }>> = {};
  for (const a of areaRows) (areasByCity[a.city.slug] ||= []).push({ slug: a.slug, name: a.name });

  const values: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(merged)) values[k] = Array.isArray(v) ? v[0] : v;
  const linkParams: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(values)) if (!(k in fixed)) linkParams[k] = v;

  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-[290px_1fr]">
      <FilterBar basePath={basePath} mode={mode} cities={cities.map((c) => ({ slug: c.slug, name: c.name }))} areasByCity={areasByCity}
        eventTypes={eventTypes.map((e) => ({ slug: e.slug, name: e.name }))} categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} values={values} fixed={fixed} total={result.total} />
      <div className="min-w-0">
        <p className="mb-4 text-sm text-ink-soft" aria-live="polite">{result.total} {mode === 'venues' ? 'hall' : 'listing'}{result.total === 1 ? '' : 's'} found</p>
        {result.items.length > 0 ? (
          <>
            <ListingGrid items={result.items} />
            <Pagination page={result.page} pages={result.pages} basePath={basePath} params={linkParams} />
            <JsonLd data={{ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: result.items.map((l, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(`/${l.kind === 'VENUE' ? 'venues' : 'vendors'}/${l.slug}`), name: l.name })) }} />
          </>
        ) : (
          <EmptyState title="No matches yet" body="Try removing a filter or widening the budget. We are adding verified listings every week — you can also tell us what you need and we will help you find it."
            action={<><Link href={basePath} className="btn-outline btn btn-sm">Clear filters</Link><Link href="/contact" className="btn-primary btn btn-sm">Ask our team</Link></>} />
        )}
      </div>
    </div>
  );
}
