'use client';
import { useActionState, useRef, useState, useTransition } from 'react';
import { Loader2, Upload } from 'lucide-react';
import { Field } from '@/components/Ui';
import { ICON_NAMES } from '@/components/Icon';
import { CHECK_LABELS, ALL_CHECKS } from '@/lib/verification';
import { importSheetAction, loginAction, saveListingAction, type FormState } from '@/app/admin/actions';
import type { Category, City, EventType, Listing, VenueDetails } from '@prisma/client';

const init: FormState = {};

export function Notice({ s }: { s: FormState }) {
  if (s.error) return <p role="alert" className="rounded-xl bg-bloom-50 p-3 text-sm font-medium text-bloom-600">{s.error}</p>;
  if (s.ok) return <p role="status" className="rounded-xl bg-peacock-50 p-3 text-sm font-medium text-peacock-700">{s.message ?? 'Saved.'}</p>;
  return null;
}

export function LoginForm() {
  const [s, action, pending] = useActionState(loginAction, init);
  return (
    <form action={action} className="space-y-4">
      <Field label="Email" required><input name="email" type="email" className="field" autoComplete="username" required autoFocus /></Field>
      <Field label="Password" required><input name="password" type="password" className="field" autoComplete="current-password" required /></Field>
      <Notice s={s} />
      <button className="btn-primary btn w-full" disabled={pending}>{pending && <Loader2 className="animate-spin" size={16} />} Sign in</button>
    </form>
  );
}

export function ImportSheetButton({ configured }: { configured: boolean }) {
  const [s, setS] = useState<FormState>({});
  const [pending, start] = useTransition();
  return (
    <div className="space-y-2">
      <button type="button" className="btn-outline btn btn-sm" disabled={pending || !configured} onClick={() => start(async () => setS(await importSheetAction()))}>
        {pending && <Loader2 className="animate-spin" size={14} />} Import from Google Sheet
      </button>
      {!configured && <p className="text-xs text-ink-mute">Set GOOGLE_SHEET_CSV_URL in .env to enable.</p>}
      <Notice s={s} />
    </div>
  );
}

export function ConfirmButton({ children, message, className = 'btn-danger btn btn-sm' }: { children: React.ReactNode; message: string; className?: string }) {
  return <button className={className} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{children}</button>;
}

type FieldDef = { name: string; label: string; type?: 'text' | 'number' | 'checkbox' | 'icon'; value?: string | number | boolean | null; required?: boolean; hint?: string; options?: Array<[string, string]>; select?: boolean };

/** Generic small form for master data (cities, areas, categories, event types). */
export function EntityForm({ action, fields, id, submit = 'Save', extra }: { action: (s: FormState, fd: FormData) => Promise<FormState>; fields: FieldDef[]; id?: string; submit?: string; extra?: React.ReactNode }) {
  const [s, act, pending] = useActionState(action, init);
  return (
    <form action={act} className="space-y-3">
      {id && <input type="hidden" name="id" value={id} />}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((f) =>
          f.type === 'checkbox' ? (
            <label key={f.name} className="flex items-center gap-2 self-end pb-2.5 text-sm font-medium text-ink-soft"><input type="checkbox" name={f.name} defaultChecked={!!f.value} className="h-4 w-4 accent-peacock-600" /> {f.label}</label>
          ) : (
            <Field key={f.name} label={f.label} required={f.required} error={s.fieldErrors?.[f.name]} hint={f.hint}>
              {f.select ? (
                <select name={f.name} defaultValue={String(f.value ?? '')} className="field" required={f.required}>{f.options?.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              ) : f.type === 'icon' ? (
                <select name={f.name} defaultValue={String(f.value ?? 'Sparkles')} className="field">{ICON_NAMES.map((n) => <option key={n}>{n}</option>)}</select>
              ) : (
                <input name={f.name} type={f.type ?? 'text'} defaultValue={f.value == null ? '' : String(f.value)} required={f.required} className="field" />
              )}
            </Field>
          ),
        )}
      </div>
      {extra}
      <Notice s={s} />
      <button className="btn-primary btn btn-sm" disabled={pending}>{pending && <Loader2 className="animate-spin" size={14} />} {submit}</button>
    </form>
  );
}

// ───────────── Listing form ─────────────
type AreaOpt = { id: string; name: string; cityId: string };
type L = (Listing & { venue: VenueDetails | null; eventTypes: Array<{ id: string }> }) | null;

export function ListingForm({ listing, cities, areas, categories, eventTypes, defaultKind = 'VENDOR' }: { listing: L; cities: City[]; areas: AreaOpt[]; categories: Category[]; eventTypes: EventType[]; defaultKind?: 'VENUE' | 'VENDOR' }) {
  const [s, action, pending] = useActionState(saveListingAction, init);
  const [kind, setKind] = useState<'VENUE' | 'VENDOR'>(listing?.kind ?? defaultKind);
  const [cityId, setCityId] = useState(listing?.cityId ?? cities.find((c) => c.isActive)?.id ?? cities[0]?.id ?? '');
  const imgRef = useRef<HTMLTextAreaElement>(null);
  const [up, setUp] = useState({ busy: false, err: '' });
  const e = s.fieldErrors ?? {};
  const v = listing?.venue;
  const sel = new Set(listing?.eventTypes.map((x) => x.id));
  const cats = categories.filter((c) => (kind === 'VENUE' ? c.isVenue : !c.isVenue));
  const t = (name: string, label: string, val?: string | number | null, o: { type?: string; required?: boolean; hint?: string; placeholder?: string } = {}) => (
    <Field label={label} required={o.required} error={e[name]} hint={o.hint}><input name={name} type={o.type ?? 'text'} defaultValue={val ?? ''} placeholder={o.placeholder} required={o.required} className="field" /></Field>
  );
  const ta = (name: string, label: string, val?: string | null, rows = 3, hint?: string) => (
    <Field label={label} error={e[name]} hint={hint}><textarea name={name} rows={rows} defaultValue={val ?? ''} className="field" /></Field>
  );
  const cb = (name: string, label: string, val?: boolean) => (
    <label className="flex items-center gap-2 text-sm font-medium text-ink-soft"><input type="checkbox" name={name} defaultChecked={!!val} className="h-4 w-4 accent-peacock-600" /> {label}</label>
  );
  const sect = (title: string, children: React.ReactNode) => (
    <fieldset className="card space-y-4 p-5"><legend className="px-1 font-display text-xl">{title}</legend>{children}</fieldset>
  );

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUp({ busy: true, err: '' });
    const urls: string[] = [];
    for (const f of Array.from(files)) {
      const fd = new FormData(); fd.append('file', f);
      const r = await fetch('/api/upload', { method: 'POST', body: fd }).then((x) => x.json()).catch(() => ({ ok: false, error: 'Upload failed' }));
      if (r.ok) urls.push(r.url); else { setUp({ busy: false, err: r.error }); return; }
    }
    if (imgRef.current) imgRef.current.value = [imgRef.current.value.trim(), ...urls].filter(Boolean).join('\n');
    setUp({ busy: false, err: '' });
  }

  return (
    <form action={action} className="space-y-6">
      {listing && <input type="hidden" name="id" value={listing.id} />}
      {s.error && <Notice s={s} />}
      {sect('Basics', (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" required error={e.kind}>
              <select name="kind" value={kind} onChange={(x) => setKind(x.target.value as 'VENUE' | 'VENDOR')} className="field"><option value="VENUE">Function hall / venue</option><option value="VENDOR">Service vendor</option></select>
            </Field>
            <Field label="Category" required error={e.categoryId}>
              <select name="categoryId" key={kind} defaultValue={cats.some((c) => c.id === listing?.categoryId) ? listing?.categoryId : cats[0]?.id} className="field">{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            </Field>
            {t('name', 'Business / hall name', listing?.name, { required: true })}
            {t('slug', 'URL slug', listing?.slug, { hint: 'Leave empty to generate from the name' })}
          </div>
          {t('tagline', 'Tagline', listing?.tagline)}
          {ta('description', 'Description', listing?.description, 5)}
          <fieldset><legend className="label">Suitable for events</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">{eventTypes.map((x) => <label key={x.id} className="flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" name="eventTypeIds" value={x.id} defaultChecked={sel.has(x.id)} className="h-4 w-4 accent-peacock-600" /> {x.name}</label>)}</div>
          </fieldset>
        </>
      ))}
      {sect('Location', (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City" required error={e.cityId}><select name="cityId" value={cityId} onChange={(x) => setCityId(x.target.value)} className="field">{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Area" error={e.areaId}><select name="areaId" key={cityId} defaultValue={listing?.areaId ?? ''} className="field"><option value="">—</option>{areas.filter((a) => a.cityId === cityId).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
          <div className="sm:col-span-2">{t('address', 'Full address', listing?.address)}</div>
          {t('pincode', 'Pincode', listing?.pincode)}
          {t('googleMapsUrl', 'Google Maps link', listing?.googleMapsUrl, { type: 'url', placeholder: 'https://maps.app.goo.gl/…' })}
          {t('latitude', 'Latitude (optional)', listing?.latitude, { type: 'number' })}
          {t('longitude', 'Longitude (optional)', listing?.longitude, { type: 'number' })}
        </div>
      ))}
      {sect('Contact', (
        <div className="grid gap-4 sm:grid-cols-2">
          {t('ownerName', 'Owner / manager', listing?.ownerName)}
          {t('contactPhone', 'Phone', listing?.contactPhone)}
          {t('whatsapp', 'WhatsApp', listing?.whatsapp)}
          {t('email', 'Email', listing?.email, { type: 'email' })}
          {t('website', 'Website', listing?.website, { type: 'url' })}
          {t('instagram', 'Instagram link', listing?.instagram, { type: 'url' })}
          {t('facebook', 'Facebook link', listing?.facebook, { type: 'url' })}
          {t('youtube', 'YouTube link', listing?.youtube, { type: 'url' })}
        </div>
      ))}
      {sect('Photos', (
        <>
          {t('coverImage', 'Cover image (optional)', listing?.coverImage, { hint: 'Defaults to the first photo' })}
          <Field label="Photos (one link per line)" error={e.images} hint="Paste https:// image links or upload files below (JPG/PNG/WebP, max 5 MB each).">
            <textarea ref={imgRef} name="images" rows={5} defaultValue={listing?.images.join('\n') ?? ''} className="field font-mono text-xs" />
          </Field>
          <label className="btn-outline btn btn-sm cursor-pointer">{up.busy ? <Loader2 className="animate-spin" size={14} /> : <Upload size={14} />} Upload photos
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(x) => upload(x.target.files)} /></label>
          {up.err && <p role="alert" className="text-sm font-medium text-bloom-600">{up.err}</p>}
        </>
      ))}
      {sect('Pricing & services', (
        <div className="grid gap-4 sm:grid-cols-2">
          {t('priceMin', 'Minimum price (₹)', listing?.priceMin, { type: 'number' })}
          {t('priceMax', 'Maximum price (₹)', listing?.priceMax, { type: 'number' })}
          <Field label="Price unit" error={e.priceUnit}><select name="priceUnit" defaultValue={listing?.priceUnit ?? 'PER_EVENT'} className="field">
            {[['PER_EVENT', 'per event'], ['PER_DAY', 'per day'], ['PER_PLATE', 'per plate'], ['PER_PERSON', 'per person'], ['PER_HOUR', 'per hour'], ['PER_KM', 'per km'], ['PER_ROOM_NIGHT', 'per room / night'], ['ON_REQUEST', 'on request']].map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select></Field>
          {t('priceNote', 'Price note', listing?.priceNote, { hint: 'e.g. "Weekday rates; peak season extra"' })}
          {t('yearsInBusiness', 'Years in business', listing?.yearsInBusiness, { type: 'number' })}
          <div className="sm:col-span-2">{ta('services', 'Services offered (comma or line separated)', listing?.services.join(', '), 2)}</div>
        </div>
      ))}
      {kind === 'VENUE' && sect('Hall details', (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {t('capacityMin', 'Min capacity', v?.capacityMin, { type: 'number' })}
          {t('capacityMax', 'Max capacity', v?.capacityMax, { type: 'number' })}
          {t('seatingCapacity', 'Seated dining capacity', v?.seatingCapacity, { type: 'number' })}
          <Field label="AC" error={e.acType}><select name="acType" defaultValue={v?.acType ?? 'BOTH'} className="field"><option value="AC">AC</option><option value="NON_AC">Non-AC</option><option value="BOTH">Both</option></select></Field>
          <Field label="Catering policy" error={e.cateringPolicy}><select name="cateringPolicy" defaultValue={v?.cateringPolicy ?? 'OUTSIDE_ALLOWED'} className="field"><option value="IN_HOUSE_ONLY">In-house only</option><option value="OUTSIDE_ALLOWED">Outside allowed</option><option value="BOTH">Both</option><option value="NOT_AVAILABLE">Not available</option></select></Field>
          {t('parkingCapacity', 'Parking capacity (vehicles)', v?.parkingCapacity, { type: 'number' })}
          {t('roomCount', 'Number of rooms', v?.roomCount, { type: 'number' })}
          <div className="flex flex-wrap items-end gap-x-5 gap-y-2 sm:col-span-2 lg:col-span-3">
            {cb('hasParking', 'Parking', v?.hasParking)}{cb('hasRooms', 'Rooms / accommodation', v?.hasRooms)}{cb('hasStage', 'Stage', v?.hasStage)}{cb('hasGenerator', 'Power backup', v?.hasGenerator)}{cb('hasBridalRoom', 'Bridal room', v?.hasBridalRoom)}{cb('hasOpenLawn', 'Open lawn', v?.hasOpenLawn)}
          </div>
          <div className="sm:col-span-2 lg:col-span-3">{ta('facilities', 'Other facilities (comma or line separated)', v?.facilities.join(', '), 2)}</div>
          <div className="sm:col-span-2 lg:col-span-3">{ta('rules', 'Rules (music cut-off, decoration, etc.)', v?.rules, 2)}</div>
        </div>
      ))}
      {sect('Verification & publishing', (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Publication status" error={e.status}><select name="status" defaultValue={listing?.status ?? 'DRAFT'} className="field">
              <option value="DRAFT">Draft (hidden)</option><option value="PENDING_REVIEW">Pending review (hidden)</option><option value="APPROVED">Approved (public)</option><option value="REJECTED">Rejected (hidden)</option><option value="ARCHIVED">Archived (hidden)</option></select></Field>
            <Field label="Verification status" error={e.verificationStatus} hint="“Verified” needs contact, owner, location and photos ticked. Auto picks the right status from the ticks.">
              <select name="verificationStatus" defaultValue={listing && (listing.verificationStatus === 'REJECTED' || listing.verificationStatus === 'IN_PROGRESS') ? listing.verificationStatus : 'AUTO'} className="field"><option value="AUTO">Auto (from ticked checks)</option><option value="UNVERIFIED">Not yet verified</option><option value="IN_PROGRESS">In progress</option><option value="PARTIALLY_VERIFIED">Partially verified</option><option value="VERIFIED">Verified</option><option value="REJECTED">Rejected</option></select></Field>
          </div>
          <fieldset><legend className="label">Checks completed by our team</legend>
            <div className="grid gap-2 sm:grid-cols-2">{ALL_CHECKS.map((k) => (
              <label key={k} className="flex items-start gap-2 rounded-xl bg-paper p-3 text-sm"><input type="checkbox" name={k} defaultChecked={!!listing?.[k]} className="mt-0.5 h-4 w-4 accent-peacock-600" /><span><span className="font-semibold">{CHECK_LABELS[k].label}</span><span className="block text-xs text-ink-mute">{CHECK_LABELS[k].help}</span></span></label>
            ))}</div>
          </fieldset>
          {ta('verificationNotes', 'Verification notes (internal — never shown publicly)', listing?.verificationNotes, 3)}
          {ta('internalNotes', 'Internal notes', listing?.internalNotes, 3)}
          <div className="flex flex-wrap gap-x-6 gap-y-2">{cb('isFeatured', 'Featured listing', listing?.isFeatured)}{cb('isSample', 'Sample / demo listing (shows a "Sample" badge, not indexed)', listing?.isSample)}</div>
        </>
      ))}
      <div className="sticky bottom-3 z-10 flex items-center gap-3 rounded-2xl border border-line bg-white/95 p-3 shadow-lift backdrop-blur">
        <button className="btn-primary btn" disabled={pending}>{pending && <Loader2 className="animate-spin" size={16} />} {listing ? 'Save changes' : 'Create listing'}</button>
        {s.error && <span className="text-sm font-medium text-bloom-600">{s.error}</span>}
      </div>
    </form>
  );
}
