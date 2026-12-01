import { z } from 'zod';
import { normalizeIndianMobile } from '@/lib/utils';

const emptyToUndef = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v ?? undefined);
const str = (max: number) => z.preprocess(emptyToUndef, z.string().trim().max(max).optional());
const reqStr = (min: number, max: number, label: string) =>
  z.string({ error: `${label} is required` }).trim().min(min, `${label} is required`).max(max, `${label} is too long`);
const optInt = (min: number, max: number) =>
  z.preprocess((v) => (v === '' || v === null || v === undefined ? undefined : Number(String(v).replace(/,/g, ''))), z.number().int().min(min).max(max).optional());
const optUrl = z.preprocess(emptyToUndef, z.string().trim().url('Enter a full link starting with https://').max(500).optional());
const optEmail = z.preprocess(emptyToUndef, z.string().trim().toLowerCase().email('Enter a valid email').max(160).optional());
export const mobile = z
  .string({ error: 'Mobile number is required' })
  .trim()
  .refine((v) => !!normalizeIndianMobile(v), 'Enter a valid 10-digit Indian mobile number')
  .transform((v) => normalizeIndianMobile(v)!);
const optMobile = z.preprocess(emptyToUndef, mobile.optional());
const honeypot = z.preprocess((v) => v ?? '', z.string().max(0, 'Spam check failed'));

export const enquirySchema = z.object({
  type: z.enum(['LISTING', 'PLAN', 'GENERAL']).default('LISTING'),
  listingId: str(40),
  eventTypeId: str(40),
  name: reqStr(2, 80, 'Name'),
  phone: mobile,
  email: optEmail,
  eventDate: z.preprocess(
    emptyToUndef,
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date').refine((d) => new Date(d + 'T23:59:59') >= new Date(), 'Event date cannot be in the past').optional(),
  ),
  guestCount: optInt(1, 100000),
  budget: optInt(0, 1_000_000_000),
  cityText: str(80),
  message: str(1500),
  consent: z.literal(true, { error: 'Please agree to be contacted so the vendor can reply' }),
  website: honeypot,
});
export type EnquiryInput = z.infer<typeof enquirySchema>;

export const vendorApplicationSchema = z.object({
  businessName: reqStr(2, 120, 'Business name'),
  ownerName: reqStr(2, 80, 'Owner name'),
  phone: mobile,
  whatsapp: optMobile,
  email: optEmail,
  city: reqStr(2, 80, 'City'),
  area: str(80),
  address: reqStr(5, 400, 'Address'),
  mapsUrl: optUrl,
  category: reqStr(2, 120, 'Category / service'),
  priceRange: str(160),
  photoLinks: str(2000),
  socialLinks: str(1000),
  proofsNotes: str(1500),
  details: str(2000),
  consent: z.literal(true, { error: 'Please confirm the details are correct and you agree to verification' }),
  website: honeypot,
});
export type VendorApplicationInput = z.infer<typeof vendorApplicationSchema>;

export const planSchema = z.object({
  eventTypeId: reqStr(5, 40, 'Event type'),
  cityId: reqStr(5, 40, 'City'),
  areaSlug: str(80),
  guestCount: z.preprocess((v) => Number(v), z.number().int().min(1, 'Enter guest count').max(100000)),
  budget: optInt(0, 1_000_000_000),
});
export type PlanInput = z.infer<typeof planSchema>;

// ── Admin forms ──
const slug = z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens');
const bool = z.preprocess((v) => v === 'on' || v === 'true' || v === true, z.boolean());

export const citySchema = z.object({
  name: reqStr(2, 80, 'Name'),
  slug: slug.optional().or(z.literal('')),
  state: reqStr(2, 80, 'State'),
  isActive: bool,
  sortOrder: optInt(0, 9999),
});
export const areaSchema = z.object({
  cityId: reqStr(5, 40, 'City'),
  name: reqStr(2, 80, 'Name'),
  pincode: str(10),
  isActive: bool,
  sortOrder: optInt(0, 9999),
});
export const categorySchema = z.object({
  name: reqStr(2, 80, 'Name'),
  slug: slug.optional().or(z.literal('')),
  icon: reqStr(2, 40, 'Icon'),
  description: str(300),
  isActive: bool,
  sortOrder: optInt(0, 9999),
});
export const eventTypeSchema = z.object({
  name: reqStr(2, 80, 'Name'),
  slug: slug.optional().or(z.literal('')),
  icon: reqStr(2, 40, 'Icon'),
  description: str(300),
  isActive: bool,
  sortOrder: optInt(0, 9999),
});

const lines = (v: unknown) =>
  typeof v === 'string'
    ? v.split(/[\n,]/).map((s) => s.trim()).filter(Boolean)
    : Array.isArray(v) ? v.map(String).map((s) => s.trim()).filter(Boolean) : [];
const urlList = z.preprocess(lines, z.array(z.string().url('Each image must be a full https:// link or an /uploads/... path')).max(20));
const textList = z.preprocess(lines, z.array(z.string().max(80)).max(40));

export const listingSchema = z
  .object({
    kind: z.enum(['VENUE', 'VENDOR']),
    name: reqStr(2, 140, 'Name'),
    slug: z.preprocess(emptyToUndef, slug.optional()),
    tagline: str(160),
    description: str(4000),
    categoryId: reqStr(5, 40, 'Category'),
    cityId: reqStr(5, 40, 'City'),
    areaId: str(40),
    address: str(400),
    pincode: str(10),
    latitude: z.preprocess(emptyToUndef, z.coerce.number().min(-90).max(90).optional()),
    longitude: z.preprocess(emptyToUndef, z.coerce.number().min(-180).max(180).optional()),
    googleMapsUrl: optUrl,
    ownerName: str(100),
    contactPhone: str(30),
    whatsapp: str(30),
    email: optEmail,
    website: optUrl,
    instagram: optUrl,
    facebook: optUrl,
    youtube: optUrl,
    coverImage: z.preprocess(emptyToUndef, z.string().trim().max(500).optional()),
    images: z.preprocess(lines, z.array(z.string().max(500)).max(20)),
    priceMin: optInt(0, 1_000_000_000),
    priceMax: optInt(0, 1_000_000_000),
    priceUnit: z.enum(['PER_EVENT', 'PER_DAY', 'PER_PLATE', 'PER_PERSON', 'PER_HOUR', 'PER_KM', 'PER_ROOM_NIGHT', 'ON_REQUEST']),
    priceNote: str(200),
    services: textList,
    yearsInBusiness: optInt(0, 150),
    status: z.enum(['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'ARCHIVED']),
    verificationStatus: z.enum(['AUTO', 'UNVERIFIED', 'IN_PROGRESS', 'PARTIALLY_VERIFIED', 'VERIFIED', 'REJECTED']),
    contactVerified: bool,
    ownerVerified: bool,
    locationVerified: bool,
    photosVerified: bool,
    documentsVerified: bool,
    verificationNotes: str(1500),
    internalNotes: str(1500),
    isFeatured: bool,
    isSample: bool,
    eventTypeIds: z.array(z.string()).default([]),
    // venue
    capacityMin: optInt(0, 100000),
    capacityMax: optInt(0, 100000),
    seatingCapacity: optInt(0, 100000),
    acType: z.enum(['AC', 'NON_AC', 'BOTH']).default('BOTH'),
    hasParking: bool,
    parkingCapacity: optInt(0, 100000),
    cateringPolicy: z.enum(['IN_HOUSE_ONLY', 'OUTSIDE_ALLOWED', 'BOTH', 'NOT_AVAILABLE']).default('OUTSIDE_ALLOWED'),
    hasRooms: bool,
    roomCount: optInt(0, 5000),
    hasStage: bool,
    hasGenerator: bool,
    hasBridalRoom: bool,
    hasOpenLawn: bool,
    facilities: textList,
    rules: str(1000),
  })
  .superRefine((v, ctx) => {
    if (v.priceMin != null && v.priceMax != null && v.priceMin > v.priceMax)
      ctx.addIssue({ code: 'custom', path: ['priceMax'], message: 'Maximum price must be higher than minimum' });
    if (v.capacityMin != null && v.capacityMax != null && v.capacityMin > v.capacityMax)
      ctx.addIssue({ code: 'custom', path: ['capacityMax'], message: 'Maximum capacity must be higher than minimum' });
    if (v.status === 'APPROVED' && !v.isSample && !v.contactPhone && !v.whatsapp)
      ctx.addIssue({ code: 'custom', path: ['contactPhone'], message: 'Add a phone or WhatsApp number before approving a real listing' });
    if (v.status === 'APPROVED' && !v.isSample && !v.address && !v.googleMapsUrl && !v.areaId)
      ctx.addIssue({ code: 'custom', path: ['address'], message: 'Add an address, map link or area before approving' });
  });
export type ListingInput = z.infer<typeof listingSchema>;
