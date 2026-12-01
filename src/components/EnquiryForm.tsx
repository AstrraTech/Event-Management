'use client';
import { useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { postJson } from '@/lib/client';
import { Field } from '@/components/Ui';
import { site } from '@/config/site';
import { whatsappLink } from '@/lib/utils';

type Props = {
  listing?: { id: string; name: string; whatsapp?: string | null; phone?: string | null };
  eventTypes: Array<{ id: string; name: string }>;
  defaults?: { eventTypeId?: string; guests?: number; budget?: number; message?: string; type?: 'LISTING' | 'PLAN' | 'GENERAL' };
  title?: string;
  submitLabel?: string;
};

export function EnquiryForm({ listing, eventTypes, defaults, title, submitLabel = 'Send enquiry' }: Props) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError(''); setErrs({});
    const res = await postJson('/api/enquiries', {
      type: listing ? 'LISTING' : defaults?.type ?? 'GENERAL',
      listingId: listing?.id,
      eventTypeId: f.get('eventTypeId') || undefined,
      name: f.get('name'), phone: f.get('phone'), email: f.get('email'),
      eventDate: f.get('eventDate'), guestCount: f.get('guestCount'), budget: f.get('budget'),
      cityText: f.get('cityText'), message: f.get('message'),
      consent: f.get('consent') === 'on', website: f.get('website') ?? '',
    });
    setBusy(false);
    if (res.ok) { setDone(true); return; }
    setError(res.error); setErrs(res.fieldErrors ?? {});
  }

  if (done) {
    const wa = listing ? whatsappLink(listing.whatsapp || listing.phone, `Hi, I just sent an enquiry for ${listing.name} on ${site.name}.`) : null;
    return (
      <div className="rounded-2xl bg-peacock-50 p-6 text-center" role="status">
        <CheckCircle2 className="mx-auto text-peacock-600" size={40} aria-hidden />
        <h3 className="mt-3 font-display text-xl text-ink">Enquiry received</h3>
        <p className="mt-2 text-sm leading-6 text-ink-soft">Our team will review it and get back to you on the number you gave. You can also contact the business directly.</p>
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn mt-4 bg-[#1FA855] text-white hover:bg-[#188a45]">Message on WhatsApp</a>}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label={title ?? 'Enquiry form'}>
      {title && <h3 className="font-display text-xl text-ink">{title}</h3>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name" required error={errs.name}><input name="name" className="field" autoComplete="name" required maxLength={80} /></Field>
        <Field label="Mobile number" required error={errs.phone}><input name="phone" className="field" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" required /></Field>
        <Field label="Email (optional)" error={errs.email}><input name="email" type="email" className="field" autoComplete="email" /></Field>
        <Field label="Event type" error={errs.eventTypeId}>
          <select name="eventTypeId" className="field" defaultValue={defaults?.eventTypeId ?? ''}>
            <option value="">Select…</option>
            {eventTypes.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Field>
        <Field label="Event date" error={errs.eventDate}><input name="eventDate" type="date" className="field" min={new Date().toISOString().slice(0, 10)} /></Field>
        <Field label="Guests" error={errs.guestCount}><input name="guestCount" type="number" min={1} className="field" defaultValue={defaults?.guests ?? ''} /></Field>
        <Field label="Budget (₹)" error={errs.budget}><input name="budget" type="number" min={0} step={1000} className="field" defaultValue={defaults?.budget ?? ''} /></Field>
        {!listing && <Field label="City / area" error={errs.cityText}><input name="cityText" className="field" placeholder="e.g. Pune, Kothrud" /></Field>}
      </div>
      <Field label="Message" error={errs.message}><textarea name="message" rows={3} className="field" maxLength={1500} defaultValue={defaults?.message ?? ''} placeholder="Tell us what you need, preferred dates, anything special…" /></Field>
      <div className="hidden" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="flex items-start gap-2.5 text-sm text-ink-soft">
        <input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-peacock-600" />
        <span>I agree to be contacted about this enquiry by {site.name} and the business. <a href="/privacy" className="font-medium text-peacock-700 underline">Privacy policy</a></span>
      </label>
      {errs.consent && <p role="alert" className="text-xs font-medium text-bloom-600">{errs.consent}</p>}
      {error && <p role="alert" className="rounded-xl bg-bloom-50 p-3 text-sm font-medium text-bloom-600">{error}</p>}
      <button className="btn-primary btn w-full" disabled={busy}>
        {busy ? <Loader2 className="animate-spin" size={17} aria-hidden /> : <Send size={17} aria-hidden />} {busy ? 'Sending…' : submitLabel}
      </button>
    </form>
  );
}
