import { createHash } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { normalizeIndianMobile } from '@/lib/utils';

/** Minimal RFC-4180 CSV parser (handles quotes, escaped quotes, commas/newlines inside quotes). */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}

// Header keyword → field. Google Form question titles vary, so we match by keywords (first match wins).
const FIELD_PATTERNS: Array<[keyof MappedApplication | 'timestamp', RegExp]> = [
  ['timestamp', /^timestamp$/i],
  ['businessName', /business.*name|name of (the )?business|firm name|company name/i],
  ['ownerName', /owner|proprietor|contact person|your name/i],
  ['whatsapp', /whats\s?app/i],
  ['phone', /contact.*(number|no)|phone|mobile/i],
  ['email', /e-?mail/i],
  ['areaText', /\barea\b|locality|neighbou?rhood/i],
  ['cityText', /\bcity\b|town/i],
  ['mapsUrl', /google.*map|map.*(link|location|url)|location.*link/i],
  ['address', /address/i],
  ['categoryText', /categor|service|type of business/i],
  ['priceRange', /price|rate|budget|charges|cost/i],
  ['photoLinks', /photo|image|picture|gallery/i],
  ['socialLinks', /social|instagram|facebook|website|youtube/i],
  ['proofsNotes', /proof|document|licen[cs]e|gst|registration|certificate/i],
  ['details', /other|additional|details|notes|about|description|remarks/i],
];

export type MappedApplication = {
  businessName: string; ownerName?: string; phone?: string; whatsapp?: string; email?: string;
  cityText?: string; areaText?: string; address?: string; mapsUrl?: string; categoryText?: string;
  priceRange?: string; photoLinks: string[]; socialLinks?: string; proofsNotes?: string; details?: string;
};

export function mapHeaders(headers: string[]) {
  const used = new Set<number>();
  const map: Partial<Record<keyof MappedApplication | 'timestamp', number>> = {};
  for (const [field, re] of FIELD_PATTERNS) {
    const idx = headers.findIndex((h, i) => !used.has(i) && re.test(h.trim()));
    if (idx >= 0) { map[field] = idx; used.add(idx); }
  }
  return map;
}

export function mapRow(headers: string[], cells: string[]): { app: MappedApplication; raw: Record<string, string>; timestamp?: string } | null {
  const map = mapHeaders(headers);
  const get = (k: keyof MappedApplication | 'timestamp') => (map[k] !== undefined ? (cells[map[k]!] ?? '').trim() : '');
  const businessName = get('businessName');
  if (!businessName) return null;
  const raw: Record<string, string> = {};
  headers.forEach((h, i) => { raw[h || `col_${i}`] = (cells[i] ?? '').trim(); });
  const clean = (s: string) => s || undefined;
  const phone = get('phone');
  const whatsapp = get('whatsapp');
  return {
    timestamp: get('timestamp'),
    raw,
    app: {
      businessName,
      ownerName: clean(get('ownerName')),
      phone: clean(normalizeIndianMobile(phone) ?? phone),
      whatsapp: clean(normalizeIndianMobile(whatsapp) ?? whatsapp),
      email: clean(get('email').toLowerCase()),
      cityText: clean(get('cityText')),
      areaText: clean(get('areaText')),
      address: clean(get('address')),
      mapsUrl: clean(get('mapsUrl')),
      categoryText: clean(get('categoryText')),
      priceRange: clean(get('priceRange')),
      photoLinks: get('photoLinks').split(/[\s,;]+/).filter((u) => /^https?:\/\//i.test(u)),
      socialLinks: clean(get('socialLinks')),
      proofsNotes: clean(get('proofsNotes')),
      details: clean(get('details')),
    },
  };
}

export function fingerprint(timestamp: string | undefined, a: MappedApplication) {
  return 'sheet:' + createHash('sha1').update([timestamp ?? '', a.businessName, a.phone ?? '', a.email ?? ''].join('|').toLowerCase()).digest('hex').slice(0, 24);
}

export type ImportResult = { total: number; created: number; skipped: number; invalid: number };

/** Reads the published Google Sheet CSV and creates VendorApplication rows. Safe to re-run: duplicates are skipped. */
export async function importFromSheet(): Promise<ImportResult> {
  const url = process.env.GOOGLE_SHEET_CSV_URL;
  if (!url) throw new Error('GOOGLE_SHEET_CSV_URL is not configured. See docs/GOOGLE_SETUP.md.');
  const res = await fetch(url, { cache: 'no-store', redirect: 'follow' });
  if (!res.ok) throw new Error(`Could not read the sheet (HTTP ${res.status}). Make sure it is published to the web as CSV.`);
  const rows = parseCSV(await res.text());
  if (rows.length < 2) return { total: 0, created: 0, skipped: 0, invalid: 0 };
  const [headers, ...data] = rows;
  const r: ImportResult = { total: data.length, created: 0, skipped: 0, invalid: 0 };
  for (const cells of data) {
    const m = mapRow(headers, cells);
    if (!m) { r.invalid++; continue; }
    const sourceKey = fingerprint(m.timestamp, m.app);
    const exists = await db.vendorApplication.findUnique({ where: { sourceKey }, select: { id: true } });
    if (exists) { r.skipped++; continue; }
    await db.vendorApplication.create({
      data: { ...m.app, source: 'GOOGLE_SHEET', sourceKey, rawData: m.raw as Prisma.InputJsonValue, submittedAt: parseTimestamp(m.timestamp) },
    });
    r.created++;
  }
  return r;
}

function parseTimestamp(ts?: string) {
  if (!ts) return new Date();
  // Google Sheets default: "12/31/2025 14:05:09" (M/D/Y) — fall back to Date parsing.
  const m = ts.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  const d = m ? new Date(+m[3], +m[1] - 1, +m[2], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)) : new Date(ts);
  return isNaN(d.getTime()) ? new Date() : d;
}

/** Forward an on-site application to the same Google Sheet via an Apps Script web app (optional, best effort). */
export async function forwardToSheet(payload: Record<string, unknown>) {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (!url) return { sent: false as const };
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ secret: process.env.GOOGLE_SHEETS_WEBHOOK_SECRET ?? '', ...payload }),
      signal: AbortSignal.timeout(8000),
    });
    return { sent: res.ok as boolean };
  } catch {
    return { sent: false as const };
  }
}
