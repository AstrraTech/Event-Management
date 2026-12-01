import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { site } from '@/config/site';
import { getServiceCategories } from '@/lib/queries';
import { telLink, whatsappLink } from '@/lib/utils';

export async function Footer() {
  const cats = await getServiceCategories().catch(() => []);
  const wa = whatsappLink(site.whatsapp);
  const tel = telLink(site.phone);
  return (
    <footer className="mt-24 bg-peacock-900 text-peacock-100">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo light />
          <p className="max-w-xs text-sm leading-6 text-peacock-200">{site.tagline} Built first for Pune, then the rest of Maharashtra.</p>
          <div className="space-y-1 text-sm">
            {tel && <a className="block hover:text-white" href={tel}>{site.phone}</a>}
            {wa && <a className="block hover:text-white" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp us</a>}
            {site.email && <a className="block hover:text-white" href={`mailto:${site.email}`}>{site.email}</a>}
          </div>
        </div>
        <div>
          <h3 className="mb-3 font-sans text-sm font-semibold text-white">Explore</h3>
          <ul className="space-y-2 text-sm">
            {[['/venues', 'Function halls & venues'], ['/services', 'All services'], ['/plan', 'Plan your function'], ['/cities', 'Cities & locations'], ['/explore', 'Browse by location']].map(([h, l]) => (
              <li key={h}><Link className="hover:text-white" href={h}>{l}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-sans text-sm font-semibold text-white">Services</h3>
          <ul className="space-y-2 text-sm">
            {cats.slice(0, 7).map((c) => (
              <li key={c.id}><Link className="hover:text-white" href={`/services/${c.slug}`}>{c.name}</Link></li>
            ))}
            <li><Link className="hover:text-white" href="/services">More categories</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-sans text-sm font-semibold text-white">Company</h3>
          <ul className="space-y-2 text-sm">
            {[['/about', 'About us'], ['/list-your-business', 'List your business'], ['/contact', 'Contact us'], ['/privacy', 'Privacy policy'], ['/terms', 'Terms & conditions']].map(([h, l]) => (
              <li key={h}><Link className="hover:text-white" href={h}>{l}</Link></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-peacock-200">
        © {new Date().getFullYear()} {site.name}. Vendors are listed for discovery only; the platform does not take bookings or payments yet.
      </div>
    </footer>
  );
}
