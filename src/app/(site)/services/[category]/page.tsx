import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { Directory } from '@/components/Directory';
import { PageHero } from '@/components/Ui';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ category: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const c = await db.category.findUnique({ where: { slug: category } });
  if (!c) return {};
  return { title: `${c.name} in Pune`, description: `${c.description ?? c.name} Find ${c.name.toLowerCase()} for weddings and events in Pune.`, alternates: { canonical: `/services/${c.slug}` } };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ category }, sp] = await Promise.all([params, searchParams]);
  const c = await db.category.findFirst({ where: { slug: category, isActive: true } });
  if (!c) notFound();
  if (c.isVenue) redirect('/venues');
  return (
    <>
      <PageHero title={c.name} intro={c.description ?? undefined} crumbs={[{ href: '/', label: 'Home' }, { href: '/services', label: 'Services' }, { label: c.name }]} />
      <Directory mode="services" basePath={`/services/${c.slug}`} sp={sp} fixed={{ category: c.slug }} />
    </>
  );
}
