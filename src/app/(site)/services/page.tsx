import type { Metadata } from 'next';
import Link from 'next/link';
import { Directory } from '@/components/Directory';
import { Icon } from '@/components/Icon';
import { PageHero } from '@/components/Ui';
import { categoryCounts, getServiceCategories } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Event services & vendors in Pune',
  description: 'Caterers, decorators, photographers, makeup artists, DJs, florists, lighting, transport, accommodation and more for weddings and events in Pune.',
  alternates: { canonical: '/services' },
};

export default async function ServicesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const [cats, counts] = await Promise.all([getServiceCategories(), categoryCounts()]);
  return (
    <>
      <PageHero title="Event services & vendors" intro="Everything beyond the venue — find the right people for food, decor, photos, music, travel and stay." crumbs={[{ href: '/', label: 'Home' }, { label: 'Services' }]}>
        <ul className="flex flex-wrap gap-2">
          {cats.map((c) => (
            <li key={c.id}><Link href={`/services/${c.slug}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-sm font-semibold text-ink-soft hover:border-peacock-500 hover:text-peacock-700"><Icon name={c.icon} size={15} /> {c.name}{counts.get(c.id) ? <span className="text-xs text-ink-mute">({counts.get(c.id)})</span> : null}</Link></li>
          ))}
        </ul>
      </PageHero>
      <Directory mode="services" basePath="/services" sp={sp} />
    </>
  );
}
