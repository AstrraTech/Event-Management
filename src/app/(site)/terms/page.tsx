import type { Metadata } from 'next';
import { PageHero } from '@/components/Ui';
import { site } from '@/config/site';

export const metadata: Metadata = { title: 'Terms & conditions', alternates: { canonical: '/terms' } };

export default function TermsPage() {
  return (
    <>
      <PageHero title="Terms & conditions" intro="Plain-language terms for using the platform. Have a lawyer review this template before launch." crumbs={[{ href: '/', label: 'Home' }, { label: 'Terms & conditions' }]} />
      <div className="container-page py-10"><div className="prose-page">
        <h2>1. What {site.name} is</h2>
        <p>A discovery platform that lists function halls and event-service providers and helps you contact them. We are not a party to any agreement between you and a business.</p>
        <h2>2. No bookings or payments (yet)</h2>
        <p>Enquiries are requests for information. Prices shown are approximate. Availability, final price and terms must be confirmed directly with the business. Do not pay anyone based only on a listing.</p>
        <h2>3. Verification</h2>
        <p>“Verified” means our team completed the listed checks at a point in time. It is not a guarantee of service quality. Report any concern and we will review it.</p>
        <h2>4. Sample listings</h2>
        <p>Listings labelled “Sample” are placeholders and do not represent real businesses.</p>
        <h2>5. For businesses</h2>
        <p>You confirm the details you submit are accurate and that you have the right to share the photos and information. We may edit, reject or remove listings at our discretion.</p>
        <h2>6. Acceptable use</h2>
        <p>No spam, scraping, false enquiries or misuse of contact details.</p>
        <h2>7. Liability</h2>
        <p>To the extent permitted by law, we are not liable for losses arising from dealings between users and businesses.</p>
        <h2>8. Changes</h2>
        <p>We may update these terms as the platform grows (for example when bookings and payments are introduced).</p>
      </div></div>
    </>
  );
}
