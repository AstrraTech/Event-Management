import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/Ui';
import { VerificationChecklist } from '@/components/Badges';
import { site } from '@/config/site';

export const metadata: Metadata = { title: 'About us', description: `${site.name} is a local-first event marketplace: halls and services for every function, starting in Pune.`, alternates: { canonical: '/about' } };

export default function AboutPage() {
  const none = { verificationStatus: 'UNVERIFIED' as const, contactVerified: true, ownerVerified: true, locationVerified: true, photosVerified: true, documentsVerified: false };
  return (
    <>
      <PageHero title="About us" intro={site.tagline} crumbs={[{ href: '/', label: 'Home' }, { label: 'About us' }]} />
      <div className="container-page py-10">
        <div className="prose-page">
          <p>Organising a wedding or family function in a city you don't know is hard. Who has a free hall? Which decorator is reliable? Who can arrange buses for guests? People end up asking relatives of relatives for phone numbers.</p>
          <p>{site.name} puts the answers in one place. Pick the city, the area and the kind of function, and see the halls and services available there — with maps, prices, and a direct line to each business.</p>
          <h2>Local first, on purpose</h2>
          <p>We are launching in Pune first and doing it properly: collecting genuine local halls and vendors, learning how people and businesses use the platform, and only then expanding — more areas, more cities, Maharashtra, and beyond.</p>
          <h2>What we do today</h2>
          <ul><li>Directory of function halls and every other event service</li><li>Search by city, area, event type, budget and capacity</li><li>Plan Your Function checklist</li><li>View, contact (call / WhatsApp) and request an enquiry</li></ul>
          <p>Online booking, payments, reviews and vendor dashboards will come later, once the basics are proven.</p>
          <h2 id="verification" className="scroll-mt-24">How verification works</h2>
          <p>We don't scrape numbers from the internet. Every business is added manually, and the word “Verified” appears only when our team has completed all of these checks:</p>
        </div>
        <div className="card mt-5 max-w-md p-5"><VerificationChecklist l={none} /><p className="mt-3 text-xs text-ink-mute">Business documents are checked where applicable and shown separately.</p></div>
        <div className="prose-page mt-5"><p>Listings that have only some checks done show how many are complete. Listings with none show “Not yet verified”. We never display a verification claim we haven't completed.</p></div>
        <div className="mt-8 flex flex-wrap gap-2"><Link href="/list-your-business" className="btn-primary btn">List your business</Link><Link href="/contact" className="btn-outline btn">Contact us</Link></div>
      </div>
    </>
  );
}
