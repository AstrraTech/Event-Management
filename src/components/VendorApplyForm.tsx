'use client';
import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { postJson } from '@/lib/client';
import { Field } from '@/components/Ui';

export function VendorApplyForm({ categories, cities }: { categories: string[]; cities: string[] }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries());
    setBusy(true); setError(''); setErrs({});
    const res = await postJson('/api/vendor-applications', { ...f, consent: f.consent === 'on' });
    setBusy(false);
    if (res.ok) setDone(true);
    else { setError(res.error); setErrs(res.fieldErrors ?? {}); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  }

  if (done)
    return (
      <div className="card p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto text-peacock-600" size={44} aria-hidden />
        <h3 className="mt-3 font-display text-2xl text-ink">Application received</h3>
        <p className="mx-auto mt-2 max-w-md text-ink-soft">Thank you. Our team will check your details and contact you. Listings appear on the site only after manual verification and approval.</p>
      </div>
    );

  return (
    <form onSubmit={onSubmit} noValidate className="card space-y-5 p-6 sm:p-8" aria-label="Business registration form">
      {error && <p role="alert" className="rounded-xl bg-bloom-50 p-3 text-sm font-medium text-bloom-600">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Business name" required error={errs.businessName}><input name="businessName" className="field" required /></Field>
        <Field label="Owner name" required error={errs.ownerName}><input name="ownerName" className="field" required /></Field>
        <Field label="Contact number" required error={errs.phone}><input name="phone" inputMode="tel" className="field" placeholder="10-digit mobile" required /></Field>
        <Field label="WhatsApp number" error={errs.whatsapp} hint="Leave empty if same as contact number"><input name="whatsapp" inputMode="tel" className="field" /></Field>
        <Field label="Email" error={errs.email}><input name="email" type="email" className="field" /></Field>
        <Field label="Category / service" required error={errs.category}>
          <input name="category" list="cat-list" className="field" placeholder="Pick or type, e.g. Function hall" required />
          <datalist id="cat-list">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label="City" required error={errs.city}>
          <input name="city" list="city-list" className="field" defaultValue={cities[0] ?? ''} required />
          <datalist id="city-list">{cities.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label="Area / locality" error={errs.area}><input name="area" className="field" placeholder="e.g. Kothrud" /></Field>
      </div>
      <Field label="Full address" required error={errs.address}><textarea name="address" rows={2} className="field" required /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Google Maps location link" error={errs.mapsUrl} hint="Open your business in Google Maps → Share → Copy link"><input name="mapsUrl" type="url" className="field" placeholder="https://maps.app.goo.gl/…" /></Field>
        <Field label="Price range" error={errs.priceRange} hint="e.g. ₹60,000–₹1,20,000 per event"><input name="priceRange" className="field" /></Field>
      </div>
      <Field label="Photo links" error={errs.photoLinks} hint="Paste Google Drive / Instagram / website links to your photos, one per line"><textarea name="photoLinks" rows={2} className="field" /></Field>
      <Field label="Social media / website links" error={errs.socialLinks}><textarea name="socialLinks" rows={2} className="field" /></Field>
      <Field label="Business details & proofs" error={errs.proofsNotes} hint="Mention documents you can share: GST, licence, shop act, ID. Do not paste ID numbers here — we will ask for them securely."><textarea name="proofsNotes" rows={2} className="field" /></Field>
      <Field label="Anything else we should know" error={errs.details}><textarea name="details" rows={3} className="field" /></Field>
      <div className="hidden" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="flex items-start gap-2.5 text-sm text-ink-soft">
        <input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-peacock-600" />
        <span>I confirm these details are correct and I agree to manual verification of my business before it is listed.</span>
      </label>
      {errs.consent && <p role="alert" className="text-xs font-medium text-bloom-600">{errs.consent}</p>}
      <button className="btn-primary btn w-full sm:w-auto" disabled={busy}>{busy && <Loader2 className="animate-spin" size={17} aria-hidden />} {busy ? 'Submitting…' : 'Submit for review'}</button>
    </form>
  );
}
