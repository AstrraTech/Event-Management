'use client';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { Icon } from '@/components/Icon';

type City = { slug: string; name: string; isActive: boolean };
type Opt = { slug: string; name: string };
type Ev = { slug: string; name: string; icon: string };

export function HeroSelector({ cities, areasByCity, eventTypes, defaultCity }: { cities: City[]; areasByCity: Record<string, Opt[]>; eventTypes: Ev[]; defaultCity?: string }) {
  const router = useRouter();
  const [city, setCity] = useState(defaultCity ?? '');
  const [area, setArea] = useState('');
  const [event, setEvent] = useState('');
  const areas = useMemo(() => (city ? areasByCity[city] ?? [] : []), [city, areasByCity]);
  const cityName = cities.find((c) => c.slug === city)?.name;

  function go(path: string) {
    const sp = new URLSearchParams();
    if (city) sp.set('city', city);
    if (area) sp.set('area', area);
    if (event) sp.set('event', event);
    router.push(`${path}?${sp}`);
  }

  return (
    <div className="card p-5 sm:p-6" role="group" aria-label="Find services for your function">
      <ol className="space-y-5">
        <li>
          <p className="label !mb-2">1. Which city is the function in?</p>
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <button key={c.slug} type="button" disabled={!c.isActive} aria-pressed={city === c.slug}
                onClick={() => { setCity(c.slug); setArea(''); }}
                className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${city === c.slug ? 'border-peacock-600 bg-peacock-600 text-white' : c.isActive ? 'border-line bg-white hover:border-peacock-500' : 'cursor-not-allowed border-dashed border-line bg-paper text-ink-mute'}`}>
                {c.name}{!c.isActive && <span className="ml-1.5 text-[11px] font-medium">soon</span>}
              </button>
            ))}
          </div>
        </li>
        <li>
          <label htmlFor="hero-area" className="label !mb-2">2. Which area?</label>
          <div className="relative">
            <MapPin size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-mute" aria-hidden />
            <select id="hero-area" className="field !pl-10" value={area} onChange={(e) => setArea(e.target.value)} disabled={!city}>
              <option value="">{city ? `Anywhere in ${cityName}` : 'Choose a city first'}</option>
              {areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
            </select>
          </div>
        </li>
        <li>
          <p className="label !mb-2">3. What kind of function?</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {eventTypes.map((e) => (
              <button key={e.slug} type="button" aria-pressed={event === e.slug} onClick={() => setEvent(event === e.slug ? '' : e.slug)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-colors ${event === e.slug ? 'border-marigold-500 bg-marigold-100 text-ink' : 'border-line bg-white text-ink-soft hover:border-peacock-500'}`}>
                <Icon name={e.icon} size={16} className={event === e.slug ? 'text-marigold-600' : 'text-peacock-600'} /> <span className="leading-tight">{e.name}</span>
              </button>
            ))}
          </div>
        </li>
      </ol>
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <button type="button" className="btn-primary btn" disabled={!city} onClick={() => go('/explore')}>Show halls & services <ArrowRight size={16} aria-hidden /></button>
        <button type="button" className="btn-outline btn" onClick={() => go('/plan')}>Plan my function</button>
      </div>
      {!city && <p className="mt-2 text-xs text-ink-mute">Pick a city to continue.</p>}
    </div>
  );
}
