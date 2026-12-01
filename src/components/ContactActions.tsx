import { MessageCircle, Phone } from 'lucide-react';
import { site } from '@/config/site';
import { telLink, whatsappLink } from '@/lib/utils';

export function ContactActions({ name, phone, whatsapp, isSample, stacked = false }: { name: string; phone?: string | null; whatsapp?: string | null; isSample?: boolean; stacked?: boolean }) {
  const wa = whatsappLink(whatsapp || phone, `Hi, I found ${name} on ${site.name}. I would like to enquire about my function.`);
  const tel = telLink(phone || whatsapp);
  if (!wa && !tel) {
    return (
      <p className="rounded-xl bg-paper p-3 text-sm text-ink-soft">
        {isSample ? 'This is a sample listing, so there are no contact details. Use the enquiry form to see how enquiries reach our team.' : 'Contact details are shared when you send an enquiry — our team will connect you.'}
      </p>
    );
  }
  return (
    <div className={stacked ? 'grid gap-2' : 'flex flex-wrap gap-2'}>
      {wa && (
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn bg-[#1FA855] text-white hover:bg-[#188a45]">
          <MessageCircle size={17} aria-hidden /> WhatsApp
        </a>
      )}
      {tel && (
        <a href={tel} className="btn-outline btn"><Phone size={17} aria-hidden /> Call</a>
      )}
    </div>
  );
}
