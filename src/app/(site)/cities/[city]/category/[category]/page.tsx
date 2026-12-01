import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Directory } from '@/components/Directory';
import { PageHero } from '@/components/Ui';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ city: string; category: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function load(city: string, category: string) {
  const [c, k] = await Promise.all([db.city.findFirst({ where: { slug: city, isActive: true } }), db.category.findFirst({ where: { slug: category, isActive: true } })]);
  return c && k ? { c, k } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city, category } = await params;
  const x = await load(city, category);
  if (!x) return {};
  return { title: `${x.k.name} in ${x.c.name}`, description: `${x.k.description ?? x.k.name} Compare options in ${x.c.name}.`, alternates: { canonical: `/cities/${x.c.slug}/category/${x.k.slug}` } };
}

export default async function CityCategoryPage({ params, searchParams }: Props) {
  const [{ city, category }, sp] = await Promise.all([params, searchParams]);
  const x = await load(city, category);
  if (!x) notFound();
  const { c, k } = x;
  return (
    <>
      <PageHero title={`${k.name} in ${c.name}`} intro={k.description ?? undefined} crumbs={[{ href: '/', label: 'Home' }, { href: `/cities/${c.slug}`, label: c.name }, { label: k.name }]} />
      <Directory mode={k.isVenue ? 'venues' : 'services'} basePath={`/cities/${c.slug}/category/${k.slug}`} sp={sp} fixed={k.isVenue ? { city: c.slug } : { city: c.slug, category: k.slug }} />
    </>
  );
}
