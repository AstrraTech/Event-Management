import Link from 'next/link';
import { BedDouble, Car, Check, ExternalLink, FlaskConical, Globe, MapPin, Snowflake, Users, Utensils } from 'lucide-react';
import { ContactActions } from '@/components/ContactActions';
import { EnquiryForm } from '@/components/EnquiryForm';
import { Gallery } from '@/components/Gallery';
import { MapEmbed } from '@/components/MapEmbed';
import { FeaturedBadge, SampleBadge, VerificationBadge, VerificationChecklist } from '@/components/Badges';
import { ListingGrid } from '@/components/ListingCard';
import { JsonLd } from '@/components/Ui';
import { absoluteUrl, formatPriceRange } from '@/lib/utils';
import type { ListingCardData, ListingDetailData } from '@/lib/queries';

const CATERING: Record<string, string> = { IN_HOUSE_ONLY: 'In-house catering only', OUTSIDE_ALLOWED: 'Outside caterers allowed', BOTH: 'In-house or outside caterers', NOT_AVAILABLE: 'No catering' };
const AC: Record<string, string> = { AC: 'Air-conditioned', NON_AC: 'Non-AC', BOTH: 'AC and Non-AC options' };

function Fact({ icon: I, label, value }: { icon: React.ComponentType<{ size?: number; className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-paper p-3.5">
      <I size={18} className="mt-0.5 shrink-0 text-peacock-600" />
      <div><p className="text-xs text-ink-mute">{label}</p><p className="text-sm font-semibold text-ink">{value}</p></div>
    </div>
  );
}

export function ListingProfile({ l, related, eventTypes }: { l: ListingDetailData; related: ListingCardData[]; eventTypes: Array<{ id: string; name: string }> }) {
  const v = l.venue;
  const images = [l.coverImage, ...l.images].filter((x): x is string => !!x).filter((x, i, a) => a.indexOf(x) === i);
  const place = [l.area?.name, l.city.name].filter(Boolean).join(', ');
  const base = l.kind === 'VENUE' ? 'venues' : 'vendors';
  const avg = l.reviews.length ? l.reviews.reduce((a, r) => a + r.rating, 0) / l.reviews.length : null;
  const socials = [[l.website, 'Website', Globe], [l.instagram, 'Instagram', ExternalLink], [l.facebook, 'Facebook', ExternalLink], [l.youtube, 'YouTube', ExternalLink]] as const;

  const ld = {
    '@context': 'https://schema.org', '@type': l.kind === 'VENUE' ? 'EventVenue' : 'LocalBusiness', name: l.name, description: l.description ?? l.tagline ?? undefined,
    url: absoluteUrl(`/${base}/${l.slug}`), image: images[0], telephone: l.contactPhone ?? undefined,
    address: { '@type': 'PostalAddress', streetAddress: l.address ?? undefined, addressLocality: l.area?.name ?? l.city.name, addressRegion: l.city.state, postalCode: l.pincode ?? undefined, addressCountry: 'IN' },
    ...(l.latitude != null && l.longitude != null ? { geo: { '@type': 'GeoCoordinates', latitude: l.latitude, longitude: l.longitude } } : {}),
    ...(v?.capacityMax ? { maximumAttendeeCapacity: v.capacityMax } : {}),
    // Ratings are only emitted when real, moderator-approved reviews exist.
    ...(avg ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: avg.toFixed(1), reviewCount: l.reviews.length } } : {}),
  };

  return (
    <div className="container-page py-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-ink-mute">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link href="/" className="hover:underline">Home</Link></li><li aria-hidden>/</li>
          <li><Link href={l.kind === 'VENUE' ? '/venues' : `/services/${l.category.slug}`} className="hover:underline">{l.kind === 'VENUE' ? 'Function halls' : l.category.name}</Link></li><li aria-hidden>/</li>
          <li aria-current="page" className="text-ink-soft">{l.name}</li>
        </ol>
      </nav>

      {l.isSample && (
        <div role="note" className="mb-5 flex items-start gap-3 rounded-2xl bg-bloom-50 p-4 text-sm text-bloom-600">
          <FlaskConical size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p><strong>Sample listing.</strong> This is placeholder content that shows how a listing looks. It is not a real business and has no verification.</p>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-8">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <VerificationBadge l={l} size="md" />{l.isFeatured && <FeaturedBadge />}{l.isSample && <SampleBadge />}
              <Link href={l.kind === 'VENUE' ? '/venues' : `/services/${l.category.slug}`} className="chip">{l.category.name}</Link>
            </div>
            <h1 className="text-3xl sm:text-4xl">{l.name}</h1>
            {l.tagline && <p className="mt-2 text-lg text-ink-soft">{l.tagline}</p>}
            <p className="mt-3 flex items-start gap-1.5 text-ink-soft"><MapPin size={17} className="mt-0.5 shrink-0 text-peacock-600" aria-hidden /> {[l.address, place].filter(Boolean).join(', ')}{l.pincode ? ` ${l.pincode}` : ''}</p>
          </div>

          <Gallery images={images} name={l.name} icon={l.category.icon} />

          {l.description && (<section aria-labelledby="about"><h2 id="about" className="text-2xl">About</h2><p className="mt-3 whitespace-pre-line leading-7 text-ink-soft">{l.description}</p></section>)}

          {v && (
            <section aria-labelledby="facts">
              <h2 id="facts" className="text-2xl">Hall details</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {(v.capacityMin || v.capacityMax) && <Fact icon={Users} label="Capacity" value={v.capacityMin && v.capacityMax ? `${v.capacityMin} – ${v.capacityMax} guests` : `Up to ${v.capacityMax ?? v.capacityMin} guests`} />}
                {v.seatingCapacity ? <Fact icon={Users} label="Seated dining" value={`${v.seatingCapacity} seats`} /> : null}
                <Fact icon={Snowflake} label="Air conditioning" value={AC[v.acType]} />
                <Fact icon={Car} label="Parking" value={v.hasParking ? (v.parkingCapacity ? `Available · ${v.parkingCapacity} vehicles` : 'Available') : 'Not available'} />
                <Fact icon={Utensils} label="Catering" value={CATERING[v.cateringPolicy]} />
                <Fact icon={BedDouble} label="Rooms / accommodation" value={v.hasRooms ? (v.roomCount ? `${v.roomCount} rooms` : 'Available') : 'Not available'} />
              </div>
              {(v.facilities.length > 0 || v.hasStage || v.hasGenerator || v.hasBridalRoom || v.hasOpenLawn) && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {[...new Set([...(v.hasStage ? ['Stage'] : []), ...(v.hasGenerator ? ['Power backup'] : []), ...(v.hasBridalRoom ? ['Bridal room'] : []), ...(v.hasOpenLawn ? ['Open lawn'] : []), ...v.facilities])].map((f) => (
                    <li key={f} className="chip"><Check size={13} className="text-peacock-600" aria-hidden /> {f}</li>
                  ))}
                </ul>
              )}
              {v.rules && <p className="mt-4 rounded-xl bg-paper p-4 text-sm text-ink-soft"><strong className="text-ink">Rules:</strong> {v.rules}</p>}
            </section>
          )}

          {l.services.length > 0 && (
            <section aria-labelledby="svc"><h2 id="svc" className="text-2xl">Services offered</h2>
              <ul className="mt-4 flex flex-wrap gap-2">{l.services.map((s) => <li key={s} className="chip"><Check size={13} className="text-peacock-600" aria-hidden /> {s}</li>)}</ul></section>
          )}

          {l.eventTypes.length > 0 && (
            <section aria-labelledby="ev"><h2 id="ev" className="text-2xl">Suitable for</h2>
              <ul className="mt-4 flex flex-wrap gap-2">{l.eventTypes.map((e) => <li key={e.id}><Link className="chip hover:border-peacock-500" href={`/events/${e.slug}`}>{e.name}</Link></li>)}</ul></section>
          )}

          <section aria-labelledby="loc"><h2 id="loc" className="mb-4 text-2xl">Location &amp; directions</h2>
            <MapEmbed name={l.name} address={l.address} area={l.area?.name} city={l.city.name} latitude={l.latitude} longitude={l.longitude} googleMapsUrl={l.googleMapsUrl} />
            {l.isSample && <p className="mt-2 text-xs text-ink-mute">Map shows the area only — sample listings have no real address.</p>}
          </section>

          <section aria-labelledby="rev"><h2 id="rev" className="text-2xl">Reviews</h2>
            {l.reviews.length ? (
              <ul className="mt-4 space-y-3">{l.reviews.map((r) => (
                <li key={r.id} className="card p-4"><p className="font-semibold">{r.authorName} <span className="text-marigold-600">{'★'.repeat(r.rating)}</span></p>{r.comment && <p className="mt-1 text-sm text-ink-soft">{r.comment}</p>}</li>
              ))}</ul>
            ) : <p className="mt-3 text-ink-soft">No reviews yet. Verified customer reviews and ratings are coming soon.</p>}
          </section>

          {related.length > 0 && <section aria-labelledby="rel"><h2 id="rel" className="mb-5 text-2xl">Similar {l.kind === 'VENUE' ? 'halls' : 'options'} nearby</h2><ListingGrid items={related} /></section>}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          <div className="card space-y-4 p-5">
            <div>
              <p className="text-xs text-ink-mute">Approximate price</p>
              <p className="font-display text-2xl text-ink">{formatPriceRange(l.priceMin, l.priceMax, l.priceUnit)}</p>
              {l.priceNote && <p className="mt-1 text-xs text-ink-mute">{l.priceNote}</p>}
              <p className="mt-1 text-xs text-ink-mute">Final price depends on date, season and requirements — confirm with the business.</p>
            </div>
            {l.ownerName && <p className="text-sm text-ink-soft">Contact: <strong className="text-ink">{l.ownerName}</strong></p>}
            <ContactActions name={l.name} phone={l.contactPhone} whatsapp={l.whatsapp} isSample={l.isSample} stacked />
            {l.email && <a href={`mailto:${l.email}`} className="block text-sm font-medium text-peacock-700 underline">{l.email}</a>}
            <ul className="flex flex-wrap gap-2">
              {socials.filter(([u]) => !!u).map(([u, label, I]) => (
                <li key={label}><a href={u!} target="_blank" rel="noopener noreferrer nofollow" className="chip hover:border-peacock-500"><I size={13} aria-hidden /> {label}</a></li>
              ))}
            </ul>
          </div>
          <div className="card p-5"><EnquiryForm listing={{ id: l.id, name: l.name, whatsapp: l.whatsapp, phone: l.contactPhone }} eventTypes={eventTypes} title="Request an enquiry" defaults={{ guests: undefined }} /></div>
          <div className="card p-5">
            <h2 className="mb-3 font-sans text-base font-bold">Verification</h2>
            <VerificationChecklist l={l} />
            <p className="mt-3 text-xs leading-5 text-ink-mute">“Verified” is shown only when our team has completed every required check. <Link href="/about#verification" className="underline">How we verify</Link></p>
          </div>
        </aside>
      </div>
      <JsonLd data={ld} />
    </div>
  );
}
