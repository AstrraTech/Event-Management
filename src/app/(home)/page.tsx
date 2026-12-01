import Link from 'next/link';
import { ArrowRight, BadgeCheck, ClipboardCheck, Phone, Search, ShieldCheck } from 'lucide-react';
import { Header } from '@/components/Header';
import { HeroSelector } from '@/components/HeroSelector';
import { Icon } from '@/components/Icon';
import { ListingGrid } from '@/components/ListingCard';
import { Section } from '@/components/Ui';
import { db } from '@/lib/db';
import { site } from '@/config/site';
import { getAllCities, getEventTypes, getServiceCategories, categoryCounts, listingCardInclude } from '@/lib/queries';

export const dynamic = 'force-dynamic';

/** Hanging marigold garland — the one decorative moment in the hero. */
function Torana() {
  const beads = Array.from({ length: 19 });
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 overflow-hidden">
      <div className="mx-auto flex max-w-[1400px] justify-between px-2">
        {beads.map((_, i) => {
          const len = 14 + Math.abs(Math.sin(i * 0.9)) * 34;
          return (
            <div key={i} className="flex flex-col items-center origin-top animate-swing" style={{ animationDelay: `${(i % 7) * 0.35}s` }}>
              <span className="w-px bg-peacock-500/60" style={{ height: len }} />
              <span className={`block rounded-full ${i % 6 === 3 ? 'h-3.5 w-3.5 bg-bloom-500' : 'h-3 w-3 bg-marigold-400'}`} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default async function HomePage() {
  const [cities, eventTypes, categories, featured, counts, vendorCount] = await Promise.all([
    getAllCities(),
    getEventTypes(),
    getServiceCategories(),
    db.listing.findMany({ where: { status: 'APPROVED' }, include: listingCardInclude, orderBy: [{ isFeatured: 'desc' }, { verifiedAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }], take: 6 }),
    categoryCounts({ city: site.launchCitySlug }),
    db.listing.count({ where: { status: 'APPROVED', isSample: false } }),
  ]);
  const areas = await db.area.findMany({ where: { isActive: true, city: { isActive: true } }, select: { name: true, slug: true, city: { select: { slug: true } } }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
  const areasByCity: Record<string, Array<{ slug: string; name: string }>> = {};
  for (const a of areas) (areasByCity[a.city.slug] ||= []).push({ slug: a.slug, name: a.name });
  const launch = cities.find((c) => c.slug === site.launchCitySlug && c.isActive);

  return (
    <>
      <div className="relative bg-peacock-900">
        <Torana />
        <Header onDark />
        <section className="relative">
          <div className="container-page grid gap-10 pb-16 pt-16 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:pb-24 lg:pt-24">
            <div className="text-white">
              <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-medium text-peacock-100">
                <BadgeCheck size={16} className="text-marigold-400" aria-hidden /> Launching first in {launch?.name ?? 'Pune'}, Maharashtra
              </p>
              <h1 className="text-4xl leading-[1.08] sm:text-5xl lg:text-6xl">Everything you need to plan a function, in one place.</h1>
              <p className="mt-5 max-w-xl text-lg leading-8 text-peacock-100">
                New to the city? Pick where and what you're celebrating. We bring the halls, caterers, decorators, photographers and every other service together — with phone and WhatsApp a tap away.
              </p>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-peacock-200">
                <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-marigold-400" aria-hidden /> Manually checked listings</li>
                <li className="flex items-center gap-2"><Phone size={16} className="text-marigold-400" aria-hidden /> Direct call &amp; WhatsApp</li>
                <li className="flex items-center gap-2"><ClipboardCheck size={16} className="text-marigold-400" aria-hidden /> Free planning checklist</li>
              </ul>
            </div>
            <HeroSelector cities={cities.map((c) => ({ slug: c.slug, name: c.name, isActive: c.isActive }))} areasByCity={areasByCity} eventTypes={eventTypes.map((e) => ({ slug: e.slug, name: e.name, icon: e.icon }))} defaultCity={launch?.slug} />
          </div>
        </section>
      </div>

      <Section title="Every service, not just the hall" intro="Pick a category to see who is available in Pune. If something is missing, tell our team and we will find it.">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <li className="col-span-2 sm:col-span-3 lg:col-span-4">
            <Link href="/venues" className="card group flex items-center gap-4 p-5 transition-shadow hover:shadow-lift">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-peacock-600 text-white"><Icon name="Landmark" size={28} /></span>
              <span className="flex-1"><span className="block font-display text-xl">Function halls &amp; venues</span><span className="text-sm text-ink-soft">Capacity, price range, AC, parking, rooms, maps and contact in one view.</span></span>
              <ArrowRight className="text-peacock-600 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={`/services/${c.slug}`} className="card flex h-full items-center gap-3 p-4 transition-shadow hover:shadow-lift">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-peacock-50 text-peacock-600"><Icon name={c.icon} size={22} /></span>
                <span className="min-w-0"><span className="block text-sm font-bold leading-tight text-ink">{c.name}</span><span className="text-xs text-ink-mute">{counts.get(c.id) ? `${counts.get(c.id)} listed` : 'Coming soon'}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Plan around the occasion" intro="Each event has its own list of things to arrange. Start from yours.">
        <div className="flex flex-wrap gap-2.5">
          {eventTypes.map((e) => (
            <Link key={e.id} href={`/events/${e.slug}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink-soft transition-colors hover:border-marigold-500 hover:bg-marigold-50">
              <Icon name={e.icon} size={16} className="text-peacock-600" /> {e.name}
            </Link>
          ))}
        </div>
      </Section>

      <Section title={vendorCount > 0 ? 'Recently listed' : 'Preview listings'} intro={vendorCount > 0 ? undefined : 'These are clearly marked samples that show how listings will look. Real, manually-verified businesses will replace them as onboarding progresses.'} action={<Link href="/venues" className="btn-ghost btn btn-sm">See all halls</Link>}>
        {featured.length ? <ListingGrid items={featured} /> : (
          <div className="card p-8 text-center text-ink-soft">We are onboarding our first verified halls and vendors. <Link className="font-semibold text-peacock-700 underline" href="/list-your-business">List your business</Link></div>
        )}
      </Section>

      <Section title="How it works" className="!mt-20">
        <ol className="grid gap-4 md:grid-cols-3">
          {[
            ['View', 'Search by city, area, event type and budget. Compare halls and vendors side by side.', Search],
            ['Contact', 'Call or WhatsApp the business directly. No middleman needed to get started.', Phone],
            ['Request enquiry', 'Send one enquiry and our team follows up so nothing slips through.', ClipboardCheck],
          ].map(([t, d, I], i) => {
            const Ic = I as typeof Search;
            return (
              <li key={t as string} className="card p-6">
                <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-marigold-100 font-display text-marigold-600">{i + 1}</span><Ic className="text-peacock-600" size={20} aria-hidden /></div>
                <h3 className="mt-4 text-xl">{t as string}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-soft">{d as string}</p>
              </li>
            );
          })}
        </ol>
      </Section>

      <section className="container-page mt-20">
        <div className="grid gap-8 overflow-hidden rounded-3xl bg-peacock-800 p-8 text-white sm:p-12 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="text-3xl sm:text-4xl">Trust is earned, not claimed.</h2>
            <p className="mt-4 leading-7 text-peacock-100">We don't copy phone numbers from the internet. A listing shows "Verified" only after our team checks the contact, the owner, the location and the photos.</p>
            <Link href="/about#verification" className="btn-accent btn mt-6">How verification works</Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {['Contact verified', 'Owner / business verified', 'Location verified', 'Photos & details verified'].map((t) => (
              <li key={t} className="flex items-center gap-3 rounded-2xl bg-white/10 p-4 text-sm font-semibold"><BadgeCheck className="text-marigold-400" size={20} aria-hidden /> {t}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page mt-20 grid gap-5 md:grid-cols-2">
        <div className="card p-8">
          <h2 className="text-2xl">Own a hall or offer a service?</h2>
          <p className="mt-2 text-ink-soft">Get listed free. Fill a short form — we verify your details and put you in front of people planning functions.</p>
          <Link href="/list-your-business" className="btn-primary btn mt-5">List your business</Link>
        </div>
        <div className="card p-8">
          <h2 className="text-2xl">Starting from scratch?</h2>
          <p className="mt-2 text-ink-soft">Tell us the event, guests and budget. Get a checklist of everything to arrange, with a rough budget split.</p>
          <Link href="/plan" className="btn-accent btn mt-5">Plan my function</Link>
        </div>
      </section>
    </>
  );
}
