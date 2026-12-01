import { BadgeCheck, Clock3, FlaskConical, ShieldAlert, Star } from 'lucide-react';
import { publicBadge, ALL_CHECKS, CHECK_LABELS } from '@/lib/verification';
import type { VerificationStatus } from '@prisma/client';
import { cn } from '@/lib/utils';

type V = { verificationStatus: VerificationStatus; contactVerified: boolean; ownerVerified: boolean; locationVerified: boolean; photosVerified: boolean; documentsVerified: boolean };

export function VerificationBadge({ l, size = 'sm' }: { l: V; size?: 'sm' | 'md' }) {
  const b = publicBadge(l);
  const Icon = b.tone === 'verified' ? BadgeCheck : b.tone === 'partial' ? Clock3 : ShieldAlert;
  return (
    <span
      title={b.detail}
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-semibold',
        size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
        b.tone === 'verified' && 'bg-peacock-600 text-white',
        b.tone === 'partial' && 'bg-marigold-100 text-marigold-600',
        b.tone === 'none' && 'bg-paper text-ink-mute ring-1 ring-line',
        b.tone === 'rejected' && 'bg-bloom-50 text-bloom-600',
      )}
    >
      <Icon size={size === 'sm' ? 13 : 16} aria-hidden /> {b.label}
    </span>
  );
}

export function VerificationChecklist({ l }: { l: V }) {
  return (
    <ul className="space-y-2.5">
      {ALL_CHECKS.map((k) => (
        <li key={k} className="flex items-start gap-2.5 text-sm">
          <span className={cn('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold', l[k] ? 'bg-peacock-600 text-white' : 'bg-paper text-ink-mute ring-1 ring-line')} aria-hidden>
            {l[k] ? '✓' : '–'}
          </span>
          <span>
            <span className={cn('font-medium', l[k] ? 'text-ink' : 'text-ink-mute')}>{CHECK_LABELS[k].label}</span>
            <span className="sr-only">{l[k] ? ' — completed' : ' — not completed'}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function SampleBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-bloom-50 px-2.5 py-1 text-xs font-semibold text-bloom-600" title="Placeholder listing for preview only — not a real business">
      <FlaskConical size={13} aria-hidden /> Sample listing
    </span>
  );
}

export function FeaturedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-marigold-400 px-2.5 py-1 text-xs font-semibold text-ink">
      <Star size={12} aria-hidden fill="currentColor" /> Featured
    </span>
  );
}
