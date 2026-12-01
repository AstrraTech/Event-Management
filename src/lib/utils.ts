import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { PriceUnit } from '@prisma/client';
import { site } from '@/config/site';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function absoluteUrl(path = '/') {
  return `${site.url}${path.startsWith('/') ? path : `/${path}`}`;
}

const inr = new Intl.NumberFormat('en-IN');
export function formatINR(n: number) {
  return `₹${inr.format(n)}`;
}

/** Compact: 50000 → ₹50K, 150000 → ₹1.5L, 25000000 → ₹2.5Cr */
export function formatINRShort(n: number) {
  if (n >= 10000000) return `₹${trim(n / 10000000)}Cr`;
  if (n >= 100000) return `₹${trim(n / 100000)}L`;
  if (n >= 1000) return `₹${trim(n / 1000)}K`;
  return `₹${n}`;
}
const trim = (n: number) => String(Math.round(n * 10) / 10).replace(/\.0$/, '');

export const PRICE_UNIT_LABEL: Record<PriceUnit, string> = {
  PER_EVENT: 'per event',
  PER_DAY: 'per day',
  PER_PLATE: 'per plate',
  PER_PERSON: 'per person',
  PER_HOUR: 'per hour',
  PER_KM: 'per km',
  PER_ROOM_NIGHT: 'per room / night',
  ON_REQUEST: 'on request',
};

export function formatPriceRange(min?: number | null, max?: number | null, unit: PriceUnit = 'ON_REQUEST') {
  if (min == null && max == null) return 'Price on request';
  const u = unit === 'ON_REQUEST' ? '' : ` ${PRICE_UNIT_LABEL[unit]}`;
  if (min != null && max != null && min !== max) return `${formatINRShort(min)} – ${formatINRShort(max)}${u}`;
  if (min != null && max != null) return `${formatINRShort(min)}${u}`;
  if (min != null) return `From ${formatINRShort(min)}${u}`;
  return `Up to ${formatINRShort(max!)}${u}`;
}

/** Returns a 10-digit Indian mobile number or null. Accepts +91 / 91 / 0 prefixes, spaces and dashes. */
export function normalizeIndianMobile(input?: string | null): string | null {
  if (!input) return null;
  let d = input.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

export function whatsappLink(number?: string | null, text?: string) {
  const n = normalizeIndianMobile(number);
  if (!n) return null;
  return `https://wa.me/91${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function telLink(number?: string | null) {
  if (!number) return null;
  const n = normalizeIndianMobile(number);
  if (n) return `tel:+91${n}`;
  const digits = number.replace(/[^\d+]/g, '');
  return digits.length >= 6 ? `tel:${digits}` : null;
}

export function mapsSearchUrl(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
export function mapsDirectionsUrl(query: string) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

export function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;
}

export function toInt(v: unknown): number | undefined {
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(String(v).replace(/,/g, ''));
  return Number.isFinite(n) ? Math.round(n) : undefined;
}

export function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
export function formatDateTime(d: Date | string) {
  return new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function first<T>(v: T | T[] | undefined): T | undefined {
  return Array.isArray(v) ? v[0] : v;
}
