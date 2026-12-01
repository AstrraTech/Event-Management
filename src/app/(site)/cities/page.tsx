import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { PageHero, Section } from '@/components/Ui';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Cities & locations', description: 'Cities and areas where we list function halls and event services. Starting in Pune, expanding across Maharashtra.', alternates: { canonical: '/cities' } };

export default async function CitiesPage() {
  const cities = await db.city.findMany({ orderBy: [{ isActive: 'desc' }, { sortOrder: 'asc' }], include: { _count: { select: { areas: true } } } });
  const live = cities.filter((c) => c.isActive), soon = cities.filter((c) => !c.isActive);
  return (
    <>
      <PageHero title="Cities & locations" intro="We are starting with one city and doing it properly: genuine local vendors first, then more cities." crumbs={[{ href: '/', label: 'Home' }, { label: 'Cities' }]} />
      <Section title="Live now">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {live.map((c) => (
            <Link key={c.id} href={`/cities/${c.slug}`} className="card p-6 transition-shadow hover:shadow-lift">
              <MapPin className="text-peacock-600" aria-hidden />
              <h3 className="mt-3 font-display text-2xl">{c.name}</h3>
              <p className="mt-1 text-sm text-ink-soft">{c.state} · {c._count.areas} areas covered</p>
            </Link>
          ))}
        </div>
      </Section>
      {soon.length > 0 && (
        <Section title="Coming next" intro="Want your city sooner? Tell us and list your business — it helps us prioritise.">
          <ul className="flex flex-wrap gap-2">{soon.map((c) => <li key={c.id} className="chip !px-4 !py-2 !text-sm">{c.name}</li>)}</ul>
          <Link href="/contact" className="btn-outline btn mt-5">Request your city</Link>
        </Section>
      )}
    </>
  );
}
