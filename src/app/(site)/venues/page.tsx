import type { Metadata } from 'next';
import { Directory } from '@/components/Directory';
import { PageHero } from '@/components/Ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Function halls & venues in Pune',
  description: 'Browse banquet halls, lawns and function venues in Pune with capacity, price range, AC, parking, rooms, maps and contact details.',
  alternates: { canonical: '/venues' },
};

export default async function VenuesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return (
    <>
      <PageHero title="Function halls & venues" intro="Compare capacity, price range, AC, parking and rooms. Open the map, then call or WhatsApp the hall directly." crumbs={[{ href: '/', label: 'Home' }, { label: 'Function halls' }]} />
      <Directory mode="venues" basePath="/venues" sp={sp} />
    </>
  );
}
