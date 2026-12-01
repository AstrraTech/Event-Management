import type { VerificationStatus } from '@prisma/client';

export const REQUIRED_CHECKS = ['contactVerified', 'ownerVerified', 'locationVerified', 'photosVerified'] as const;
export const OPTIONAL_CHECKS = ['documentsVerified'] as const;
export const ALL_CHECKS = [...REQUIRED_CHECKS, ...OPTIONAL_CHECKS] as const;
export type CheckKey = (typeof ALL_CHECKS)[number];

export const CHECK_LABELS: Record<CheckKey, { label: string; help: string }> = {
  contactVerified: { label: 'Contact verified', help: 'We called/messaged the number and reached the business.' },
  ownerVerified: { label: 'Owner / business verified', help: 'Owner identity and business existence confirmed.' },
  locationVerified: { label: 'Location verified', help: 'Address and map pin checked (visit, video call or proof).' },
  photosVerified: { label: 'Photos & details verified', help: 'Photos are genuine and details match reality.' },
  documentsVerified: { label: 'Business documents checked', help: 'Applicable licences/GST/registration seen (where relevant).' },
};

type Checks = Partial<Record<CheckKey, boolean>>;

export function missingRequiredChecks(c: Checks) {
  return REQUIRED_CHECKS.filter((k) => !c[k]);
}

export function countChecks(c: Checks) {
  return ALL_CHECKS.filter((k) => c[k]).length;
}

/** Status the system derives from the ticked checks. "Verified" needs ALL required checks. */
export function deriveStatus(c: Checks): VerificationStatus {
  const missing = missingRequiredChecks(c).length;
  if (missing === 0) return 'VERIFIED';
  return countChecks(c) > 0 ? 'PARTIALLY_VERIFIED' : 'UNVERIFIED';
}

export function validateStatusChange(requested: VerificationStatus, c: Checks): string | null {
  if (requested === 'VERIFIED') {
    const missing = missingRequiredChecks(c);
    if (missing.length) return `Cannot mark as Verified. Missing checks: ${missing.map((k) => CHECK_LABELS[k].label).join(', ')}.`;
  }
  return null;
}

export type Badge = { label: string; tone: 'verified' | 'partial' | 'none' | 'rejected'; detail: string };

/** What the public sees. The word "Verified" only appears for status VERIFIED. */
export function publicBadge(l: { verificationStatus: VerificationStatus } & Checks): Badge {
  const n = countChecks(l);
  switch (l.verificationStatus) {
    case 'VERIFIED':
      return { label: 'Verified', tone: 'verified', detail: 'All required checks completed by our team.' };
    case 'PARTIALLY_VERIFIED':
    case 'IN_PROGRESS':
      return { label: n > 0 ? `${n} of ${ALL_CHECKS.length} checks done` : 'Verification in progress', tone: 'partial', detail: 'Some checks are complete; the rest are in progress.' };
    case 'REJECTED':
      return { label: 'Not verified', tone: 'rejected', detail: 'This listing did not pass verification.' };
    default:
      return { label: 'Not yet verified', tone: 'none', detail: 'We have not completed verification for this listing yet.' };
  }
}
