'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Check, ClipboardCopy, Loader2, MessageCircle, Printer } from 'lucide-react';
import { Icon } from '@/components/Icon';
import { Field } from '@/components/Ui';
import { EnquiryForm } from '@/components/EnquiryForm';
import { postJson } from '@/lib/client';
import { splitBudget, type PlanItem } from '@/lib/plan';
import { formatINR, whatsappLink } from '@/lib/utils';
import { site } from '@/config/site';

type Opt = { slug: string; name: string };
type City = { id: string; slug: string; name: string; areas: Opt[] };
type Ev = { id: string; slug: string; name: string };

type Plan = { eventType: Ev; city: { name: string; slug: string }; checklist: PlanItem[] };

export function PlanWizard({ cities, eventTypes, initial }: { cities: City[]; eventTypes: Ev[]; initial: { city?: string; event?: string; area?: string } }) {
  const [cityId, setCityId] = useState(cities.find((c) => c.slug === initial.city)?.id ?? cities[0]?.id ?? '');
  const [eventTypeId, setEventTypeId] = useState(eventTypes.find((e) => e.slug === initial.event)?.id ?? '');
  const [areaSlug, setAreaSlug] = useState(initial.area ?? '');
  const [guests, setGuests] = useState('');
  const [budget, setBudget] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [plan, setPlan] = useState<Plan | null>(null);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  const city = cities.find((c) => c.id === cityId);
  const total = Number(budget) || 0;
  const guestN = Number(guests) || 0;

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(''); setErrs({});
    const res = await postJson<Plan>('/api/plan', { eventTypeId, cityId, areaSlug: areaSlug || undefined, guestCount: guests, budget: budget || undefined });
    setBusy(false);
    if (!res.ok) { setError(res.error); setErrs(res.fieldErrors ?? {}); return; }
    setPlan(res as unknown as Plan);
    setTicked(new Set((res as unknown as Plan).checklist.filter((c) => c.essential).map((c) => c.slug)));
    setTimeout(() => document.getElementById('plan-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  const selected = useMemo(() => plan?.checklist.filter((c) => ticked.has(c.slug)) ?? [], [plan, ticked]);
  const split = useMemo(() => splitBudget(selected, total), [selected, total]);

  const linkFor = (c: PlanItem) => {
    const sp = new URLSearchParams({ city: plan!.city.slug });
    if (areaSlug) sp.set('area', areaSlug);
    sp.set('event', plan!.eventType.slug);
    if (c.isVenue) {
      if (guestN) sp.set('guests', String(guestN));
      return `/venues?${sp}`;
    }
    sp.set('category', c.slug);
    return `/services?${sp}`;
  };

  const summary = () => plan ? [
    `${plan.eventType.name} in ${plan.city.name}${guestN ? ` — ${guestN} guests` : ''}${total ? ` — budget ${formatINR(total)}` : ''}`,
    '', 'Checklist:', ...selected.map((c) => `☐ ${c.name}${split[c.slug] ? ` (≈ ${formatINR(split[c.slug])})` : ''}`), '', `Planned with ${site.name}: ${site.url}/plan`,
  ].join('\n') : '';

  const toggle = (slug: string) => setTicked((s) => { const n = new Set(s); n.has(slug) ? n.delete(slug) : n.add(slug); return n; });
  const copy = async () => { try { await navigator.clipboard.writeText(summary()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ } };
  const shareWa = site.whatsapp ? null : `https://wa.me/?text=${encodeURIComponent(summary())}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
      <form onSubmit={generate} className="card h-fit space-y-4 p-5 lg:sticky lg:top-20" noValidate aria-label="Plan details">
        <h2 className="font-sans text-lg font-bold">Tell us about your function</h2>
        <Field label="Event type" required error={errs.eventTypeId}>
          <select className="field" value={eventTypeId} onChange={(e) => setEventTypeId(e.target.value)} required>
            <option value="">Select…</option>{eventTypes.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Field>
        <Field label="City" required error={errs.cityId}>
          <select className="field" value={cityId} onChange={(e) => { setCityId(e.target.value); setAreaSlug(''); }}>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </Field>
        <Field label="Area (optional)">
          <select className="field" value={areaSlug} onChange={(e) => setAreaSlug(e.target.value)}>
            <option value="">Anywhere in {city?.name}</option>{city?.areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
          </select>
        </Field>
        <Field label="Number of guests" required error={errs.guestCount}><input className="field" type="number" min={1} value={guests} onChange={(e) => setGuests(e.target.value)} placeholder="e.g. 300" /></Field>
        <Field label="Total budget (₹, optional)" error={errs.budget} hint="Used only for an indicative split across your checklist."><input className="field" type="number" min={0} step={5000} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. 1500000" /></Field>
        {error && <p role="alert" className="rounded-xl bg-bloom-50 p-3 text-sm font-medium text-bloom-600">{error}</p>}
        <button className="btn-primary btn w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" size={16} aria-hidden />} Build my checklist</button>
      </form>

      <div id="plan-result" className="min-w-0 scroll-mt-24">
        {!plan ? (
          <div className="card grid min-h-[320px] place-items-center p-8 text-center">
            <div className="max-w-md">
              <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-marigold-100 text-marigold-600"><Check size={28} aria-hidden /></div>
              <h2 className="font-display text-2xl">Your checklist appears here</h2>
              <p className="mt-2 text-ink-soft">Choose an event type, city and guest count. We will list everything people usually need — venue, catering, decoration and more — and show what is available.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl sm:text-3xl">{plan.eventType.name} in {plan.city.name}</h2>
              <p className="mt-1 text-ink-soft">{guestN} guests{total ? ` · budget ${formatINR(total)}` : ''}. Untick anything you don't need.</p>
            </div>
            <ul className="space-y-3">
              {plan.checklist.map((c) => {
                const on = ticked.has(c.slug);
                return (
                  <li key={c.slug} className={`card flex flex-wrap items-center gap-3 p-4 transition-opacity ${on ? '' : 'opacity-60'}`}>
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                      <input type="checkbox" checked={on} onChange={() => toggle(c.slug)} className="h-5 w-5 accent-peacock-600" />
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-peacock-50 text-peacock-600"><Icon name={c.icon} size={20} /></span>
                      <span className="min-w-0">
                        <span className="block font-semibold text-ink">{c.name}</span>
                        <span className="block text-xs text-ink-mute">{c.count > 0 ? `${c.count} listed${areaSlug ? ' here' : ' in ' + plan.city.name}` : 'No listings yet'}{c.essential ? ' · usually needed' : ''}</span>
                      </span>
                    </label>
                    {on && split[c.slug] ? <span className="text-sm font-semibold text-ink-soft" title="Indicative planning split, not a quote">≈ {formatINR(split[c.slug])}</span> : null}
                    <Link href={linkFor(c)} className="btn-outline btn btn-sm">Explore</Link>
                  </li>
                );
              })}
            </ul>
            {total > 0 && <p className="text-xs text-ink-mute">Amounts are a rough planning split across ticked items — real quotes vary a lot by vendor, season and guest count.</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={copy} className="btn-outline btn btn-sm">{copied ? <Check size={14} /> : <ClipboardCopy size={14} aria-hidden />} {copied ? 'Copied' : 'Copy checklist'}</button>
              <a href={shareWa ?? whatsappLink(site.whatsapp, summary()) ?? '#'} target="_blank" rel="noopener noreferrer" className="btn-outline btn btn-sm"><MessageCircle size={14} aria-hidden /> Share on WhatsApp</a>
              <button type="button" onClick={() => window.print()} className="btn-outline btn btn-sm"><Printer size={14} aria-hidden /> Print</button>
            </div>
            <div className="card p-5 sm:p-6">
              <EnquiryForm eventTypes={eventTypes} title="Want our team to help you find vendors?" submitLabel="Send my plan to the team"
                defaults={{ type: 'PLAN', eventTypeId: plan.eventType.id, guests: guestN || undefined, budget: total || undefined, message: summary() }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
