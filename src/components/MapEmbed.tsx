import { ExternalLink, Navigation } from 'lucide-react';
import { site } from '@/config/site';
import { mapsDirectionsUrl, mapsSearchUrl } from '@/lib/utils';

type P = { name: string; address?: string | null; area?: string | null; city: string; latitude?: number | null; longitude?: number | null; googleMapsUrl?: string | null };

export function MapEmbed({ name, address, area, city, latitude, longitude, googleMapsUrl }: P) {
  const hasPin = latitude != null && longitude != null;
  const query = hasPin ? `${latitude},${longitude}` : [name, address, area, city].filter(Boolean).join(', ');
  const embed = site.mapsKey
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(site.mapsKey)}&q=${encodeURIComponent(query)}&zoom=15`
    : `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-line bg-peacock-50">
        <iframe title={`Map showing ${name}`} src={embed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-72 w-full border-0 sm:h-80" allowFullScreen />
      </div>
      <div className="flex flex-wrap gap-2">
        <a className="btn-primary btn btn-sm" href={mapsDirectionsUrl(query)} target="_blank" rel="noopener noreferrer"><Navigation size={14} aria-hidden /> Get directions</a>
        <a className="btn-outline btn btn-sm" href={googleMapsUrl || mapsSearchUrl(query)} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} aria-hidden /> Open in Google Maps</a>
      </div>
    </div>
  );
}
