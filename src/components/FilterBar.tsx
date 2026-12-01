'use client';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';

type Opt = { slug: string; name: string };
type Props = {
  basePath: string;
  mode: 'venues' | 'services';
  cities: Opt[];
  areasByCity: Record<string, Opt[]>;
  eventTypes: Opt[];
  categories?: Opt[];
  values: Record<string, string | undefined>;
  fixed?: Record<string, string>; // params pinned by the page (e.g. category on a category page)
  total: number;
};

const BUDGETS = [
  ['', 'Any budget'], ['0-50000', 'Under ₹50K'], ['50000-100000', '₹50K – ₹1L'], ['100000-300000', '₹1L – ₹3L'], ['300000-1000000', '₹3L – ₹10L'], ['1000000-', 'Above ₹10L'],
] as const;

export function FilterBar({ basePath, mode, cities, areasByCity, eventTypes, categories, values, fixed = {}, total }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [city, setCity] = useState(values.city ?? fixed.city ?? '');
  const areas = useMemo(() => (city ? areasByCity[city] ?? [] : []), [city, areasByCity]);
  const budget = `${values.budgetMin ?? ''}-${values.budgetMax ?? ''}`;
  const activeCount = Object.entries(values).filter(([k, v]) => v && !['sort', 'page'].includes(k) && !(k in fixed)).length;

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const sp = new URLSearchParams();
    for (const [k, v] of f.entries()) {
      if (k === 'budget') {
        const [min, max] = String(v).split('-');
        if (min && min !== '0') sp.set('budgetMin', min);
        if (max) sp.set('budgetMax', max);
      } else if (typeof v === 'string' && v.trim() && !(k in fixed)) sp.set(k, v.trim());
    }
    router.push(sp.toString() ? `${basePath}?${sp}` : basePath);
    setOpen(false);
  }

  const fld = 'field !py-2';
  return (
    <aside className="lg:sticky lg:top-20 lg:self-start" aria-label="Filters">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="btn-outline btn mb-3 w-full lg:hidden">
        <SlidersHorizontal size={16} aria-hidden /> Filters{activeCount ? ` (${activeCount})` : ''}
      </button>
      <form onSubmit={submit} className={`card space-y-4 p-4 ${open ? 'block' : 'hidden'} lg:block`}>
        <div className="flex items-center justify-between">
          <h2 className="font-sans text-base font-bold">Filter results</h2>
          {activeCount > 0 && <button type="button" className="flex items-center gap-1 text-xs font-semibold text-bloom-600 hover:underline" onClick={() => { router.push(basePath + (fixed.city ? '' : '')); setOpen(false); }}><X size={13} aria-hidden /> Clear all</button>}
        </div>
        <div><label className="label" htmlFor="f-q">Search</label><input id="f-q" name="q" defaultValue={values.q} className={fld} placeholder="Name, service, area…" /></div>
        {!fixed.city && (
          <div><label className="label" htmlFor="f-city">City</label>
            <select id="f-city" name="city" value={city} onChange={(e) => setCity(e.target.value)} className={fld}>
              <option value="">All cities</option>
              {cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select></div>
        )}
        {!fixed.area && (
          <div><label className="label" htmlFor="f-area">Area</label>
            <select id="f-area" name="area" defaultValue={values.area ?? ''} key={city} disabled={!city} className={fld}>
              <option value="">{city ? 'All areas' : 'Choose a city first'}</option>
              {areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
            </select></div>
        )}
        <div><label className="label" htmlFor="f-event">Event type</label>
          <select id="f-event" name="event" defaultValue={values.event ?? ''} className={fld}>
            <option value="">Any event</option>
            {eventTypes.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
          </select></div>
        {mode === 'services' && categories && !fixed.category && (
          <div><label className="label" htmlFor="f-cat">Service category</label>
            <select id="f-cat" name="category" defaultValue={values.category ?? ''} className={fld}>
              <option value="">All services</option>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select></div>
        )}
        <div><label className="label" htmlFor="f-budget">Budget</label>
          <select id="f-budget" name="budget" defaultValue={BUDGETS.some(([v]) => v === budget) ? budget : ''} className={fld}>
            {BUDGETS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></div>
        {mode === 'venues' && (
          <>
            <div><label className="label" htmlFor="f-guests">Guests (minimum capacity)</label><input id="f-guests" name="guests" type="number" min={1} defaultValue={values.guests} className={fld} placeholder="e.g. 300" /></div>
            <div><label className="label" htmlFor="f-ac">AC</label>
              <select id="f-ac" name="ac" defaultValue={values.ac ?? ''} className={fld}><option value="">AC or Non-AC</option><option value="AC">AC available</option><option value="NON_AC">Non-AC available</option></select></div>
            <fieldset className="space-y-2">
              <legend className="label">Facilities</legend>
              {[['parking', 'Parking'], ['rooms', 'Rooms / accommodation'], ['catering', 'Catering available']].map(([k, l]) => (
                <label key={k} className="flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" name={k} value="1" defaultChecked={values[k] === '1'} className="h-4 w-4 accent-peacock-600" /> {l}</label>
              ))}
            </fieldset>
          </>
        )}
        <label className="flex items-center gap-2 text-sm font-medium text-ink-soft"><input type="checkbox" name="verified" value="1" defaultChecked={values.verified === '1'} className="h-4 w-4 accent-peacock-600" /> Verified listings only</label>
        <div><label className="label" htmlFor="f-sort">Sort by</label>
          <select id="f-sort" name="sort" defaultValue={values.sort ?? ''} className={fld}>
            <option value="">Recommended</option><option value="newest">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
            {mode === 'venues' && <option value="capacity">Largest capacity</option>}
          </select></div>
        <button className="btn-primary btn w-full">Show {total} result{total === 1 ? '' : 's'}</button>
      </form>
    </aside>
  );
}
