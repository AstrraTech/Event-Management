import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { ListingProfile } from '@/components/ListingProfile';
import { db } from '@/lib/db';
import { getEventTypes, getPublicListing, getRelatedListings } from '@/lib/queries';
import { truncate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const l = await getPublicListing(slug, 'VENDOR');
  if (!l) return {};
  const place = [l.area?.name, l.city.name].filter(Boolean).join(', ');
  return {
    title: `${l.name} — ${l.category.name} in ${place}`,
    description: truncate(l.description || l.tagline || `${l.name}, ${l.category.name} in ${place}.`, 155),
    alternates: { canonical: `/vendors/${l.slug}` },
    robots: { index: !l.isSample, follow: true }, // sample listings are never indexed
    openGraph: { images: l.coverImage || l.images[0] ? [l.coverImage || l.images[0]!] : undefined },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const l = await getPublicListing(slug, 'VENDOR');
  if (!l) notFound();
  const [related, eventTypes] = await Promise.all([getRelatedListings(l), getEventTypes()]);
  after(() => db.listing.update({ where: { id: l.id }, data: { viewCount: { increment: 1 } } }).catch(() => undefined));
  return <ListingProfile l={l} related={related} eventTypes={eventTypes.map((e) => ({ id: e.id, name: e.name }))} />;
}
