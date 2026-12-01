import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { PageHero } from '@/components/Ui';
import { VendorApplyForm } from '@/components/VendorApplyForm';
import { site } from '@/config/site';
import { getActiveCities, getCategories } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'List your business', description: 'Own a function hall or offer event services in Pune? Register your business for free. We verify every listing manually.', alternates: { canonical: '/list-your-business' } };

export default async function ListYourBusinessPage() {
  const [cats, cities] = await Promise.all([getCategories(), getActiveCities()]);
  return (
    <>
      <PageHero title="List your business" intro="Free to list. Share your details, we verify them manually, and approved businesses appear on the site for people planning functions." crumbs={[{ href: '/', label: 'Home' }, { label: 'List your business' }]} />
      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          {site.googleFormEmbedUrl && (
            <section aria-labelledby="gform">
              <h2 id="gform" className="mb-3 text-2xl">Register with our Google Form</h2>
              <div className="overflow-hidden rounded-2xl border border-line bg-white">
                <iframe title="Vendor registration Google Form" src={site.googleFormEmbedUrl} className="h-[900px] w-full border-0" loading="lazy">Loading…</iframe>
              </div>
              {site.googleFormUrl && <a href={site.googleFormUrl} target="_blank" rel="noopener noreferrer" className="btn-outline btn btn-sm mt-3"><ExternalLink size={14} aria-hidden /> Open the form in a new tab</a>}
            </section>
          )}
          <section aria-labelledby="native">
            <h2 id="native" className="mb-3 text-2xl">{site.googleFormEmbedUrl ? 'Or apply directly on this site' : 'Register your business'}</h2>
            {!site.googleFormEmbedUrl && site.googleFormUrl && <a href={site.googleFormUrl} target="_blank" rel="noopener noreferrer" className="btn-outline btn btn-sm mb-3"><ExternalLink size={14} aria-hidden /> Prefer Google Forms? Open it here</a>}
            <VendorApplyForm categories={cats.map((c) => c.name)} cities={cities.map((c) => c.name)} />
          </section>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card p-5">
            <h2 className="font-sans text-base font-bold">What happens next</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink-soft">
              <li>You submit your details.</li><li>Our team calls you to confirm contact and ownership.</li><li>We check your location and photos.</li><li>Your listing goes live. “Verified” appears only after every required check is done.</li>
            </ol>
          </div>
          <div className="card p-5 text-sm text-ink-soft"><h2 className="font-sans text-base font-bold text-ink">Good to have ready</h2><ul className="mt-2 list-disc space-y-1 pl-5"><li>Clear photos of your work or venue</li><li>Google Maps link</li><li>Price range</li><li>Business proofs (GST / licence / ID) — shared securely later</li></ul></div>
        </aside>
      </div>
    </>
  );
}
