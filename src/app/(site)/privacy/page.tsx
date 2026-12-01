import type { Metadata } from 'next';
import { PageHero } from '@/components/Ui';
import { site } from '@/config/site';

export const metadata: Metadata = { title: 'Privacy policy', alternates: { canonical: '/privacy' } };

export default function PrivacyPage() {
  return (
    <>
      <PageHero title="Privacy policy" intro="What we collect, why, and your choices. Have a lawyer review this template before launch." crumbs={[{ href: '/', label: 'Home' }, { label: 'Privacy policy' }]} />
      <div className="container-page py-10"><div className="prose-page">
        <h2>What we collect</h2>
        <ul><li><strong>Enquiries:</strong> name, mobile number, optional email, event details and your message.</li><li><strong>Vendor applications:</strong> business and contact details, links and notes you submit.</li><li><strong>Plan requests:</strong> event type, city, guest count and budget (no contact details unless you send an enquiry).</li><li><strong>Technical data:</strong> a hashed form of your IP address for spam protection; standard server logs.</li></ul>
        <h2>How we use it</h2>
        <p>To pass your enquiry to the business you chose or to our team, to contact you about it, to verify vendors, and to improve the platform. We do not sell personal data.</p>
        <h2>Sharing</h2>
        <p>Your enquiry is shared with the business you contacted. Vendor details you submit are used for verification and, once approved, shown publicly as part of your listing (never your verification documents).</p>
        <h2>Google services</h2>
        <p>Vendor Google Forms, Google Sheets and Google Maps are operated by Google under its own privacy terms.</p>
        <h2>Retention &amp; your rights</h2>
        <p>Ask us to access, correct or delete your data at {site.email ? <a className="underline" href={`mailto:${site.email}`}>{site.email}</a> : 'the contact details on our Contact page'}. We keep enquiry records only as long as needed for the purposes above.</p>
        <h2>Cookies</h2>
        <p>The public site does not use advertising or tracking cookies. Admin sign-in uses a secure session cookie.</p>
      </div></div>
    </>
  );
}
