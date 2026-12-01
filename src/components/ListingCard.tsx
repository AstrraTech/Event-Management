import Link from 'next/link';
import { MapPin, Users, Snowflake, Car } from 'lucide-react';
import { Icon } from '@/components/Icon';
import { FeaturedBadge, SampleBadge, VerificationBadge } from '@/components/Badges';
import { formatPriceRange } from '@/lib/utils';
import type { ListingCardData } from '@/lib/queries';

const GRADIENTS = [
  'from-peacock-600 to-peacock-800', 'from-marigold-400 to-bloom-500', 'from-bloom-500 to-peacock-700', 'from-peacock-500 to-marigold-500', 'from-ink to-peacock-600',
];
function gradientFor(slug: string) {
  let h = 0;
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return GRADIENTS[h % GRADIENTS.length];
}

export function listingHref(l: { kind: 'VENUE' | 'VENDOR'; slug: string }) {
  return l.kind === 'VENUE' ? `/venues/${l.slug}` : `/vendors/${l.slug}`;
}

export function ListingCard({ l }: { l: ListingCardData }) {
  const v = l.venue;
  return (
    <article className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-lift">
      <Link href={listingHref(l)} className="block" aria-label={`View ${l.name}`}>
        <div className="relative aspect-[16/10] overflow-hidden bg-peacock-100">
          {l.coverImage || l.images[0] ? (
            <img src={l.coverImage || l.images[0]} alt={`${l.name} — photo`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <div className={`grid h-full w-full place-items-center bg-gradient-to-br ${gradientFor(l.slug)}`}>
              <Icon name={l.category.icon} size={44} className="text-white/85" strokeWidth={1.5} />
            </div>
          )}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {l.isFeatured && <FeaturedBadge />}
            {l.isSample && <SampleBadge />}
          </div>
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <VerificationBadge l={l} />
          <span className="chip">{l.category.name}</span>
        </div>
        <div>
          <h3 className="font-sans text-lg font-bold leading-snug text-ink">
            <Link href={listingHref(l)} className="hover:text-peacock-700">{l.name}</Link>
          </h3>
          <p className="mt-1 flex items-center gap-1 text-sm text-ink-mute">
            <MapPin size={14} aria-hidden /> {[l.area?.name, l.city.name].filter(Boolean).join(', ')}
          </p>
        </div>
        {v && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
            {(v.capacityMax || v.capacityMin) && (
              <li className="flex items-center gap-1"><Users size={14} aria-hidden /> {v.capacityMin && v.capacityMax ? `${v.capacityMin}–${v.capacityMax}` : `Up to ${v.capacityMax ?? v.capacityMin}`} guests</li>
            )}
            <li className="flex items-center gap-1"><Snowflake size={14} aria-hidden /> {v.acType === 'AC' ? 'AC' : v.acType === 'NON_AC' ? 'Non-AC' : 'AC / Non-AC'}</li>
            {v.hasParking && <li className="flex items-center gap-1"><Car size={14} aria-hidden /> Parking</li>}
          </ul>
        )}
        {!v && l.services.length > 0 && <p className="line-clamp-2 text-sm text-ink-soft">{l.services.slice(0, 4).join(' · ')}</p>}
        <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
          <p className="text-sm font-semibold text-ink">{formatPriceRange(l.priceMin, l.priceMax, l.priceUnit)}</p>
          <Link href={listingHref(l)} className="text-sm font-semibold text-peacock-700 hover:underline">View details</Link>
        </div>
      </div>
    </article>
  );
}

export function ListingGrid({ items }: { items: ListingCardData[] }) {
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((l) => <ListingCard key={l.id} l={l} />)}</div>;
}
