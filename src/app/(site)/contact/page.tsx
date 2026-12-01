import type { Metadata } from 'next';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { EnquiryForm } from '@/components/EnquiryForm';
import { PageHero } from '@/components/Ui';
import { site } from '@/config/site';
import { getEventTypes } from '@/lib/queries';
import { first, telLink, whatsappLink } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Contact us', description: `Talk to the ${site.name} team about halls, vendors, your event, or listing your business.`, alternates: { canonical: '/contact' } };

export default async function ContactPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const topic = first(sp.topic)?.slice(0, 80);
  const events = await getEventTypes();
  const wa = whatsappLink(site.whatsapp, `Hi, I need help planning a function.`), tel = telLink(site.phone);
  const rows = [[tel, Phone, site.phone, 'Call'], [wa, MessageCircle, 'Chat with us', 'WhatsApp'], [site.email ? `mailto:${site.email}` : null, Mail, site.email, 'Email']] as const;
  return (
    <>
      <PageHero title="Contact us" intro="Tell us what you need and we will help you find the right hall or vendor." crumbs={[{ href: '/', label: 'Home' }, { label: 'Contact us' }]} />
      <div className="container-page grid gap-8 py-10 lg:grid-cols-[1fr_360px]">
        <div className="card p-6 sm:p-8">
          <EnquiryForm eventTypes={events.map((e) => ({ id: e.id, name: e.name }))} title="Send us a message" submitLabel="Send message" defaults={{ type: 'GENERAL', message: topic ? `I'm looking for: ${topic}\n` : undefined }} />
        </div>
        <aside className="space-y-3">
          {rows.filter(([h]) => !!h).map(([h, I, t, l]) => (
            <a key={l} href={h!} target={l === 'WhatsApp' ? '_blank' : undefined} rel="noopener noreferrer" className="card flex items-center gap-3 p-4 hover:shadow-lift"><span className="grid h-11 w-11 place-items-center rounded-xl bg-peacock-50 text-peacock-600"><I size={20} aria-hidden /></span><span><span className="block text-xs text-ink-mute">{l}</span><span className="font-semibold">{t}</span></span></a>
          ))}
          {!tel && !wa && !site.email && <p className="card p-4 text-sm text-ink-soft">Use the form and our team will call you back.</p>}
        </aside>
      </div>
    </>
  );
}
