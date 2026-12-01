'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { loginAdmin, logoutAdmin, requireAdmin } from '@/lib/auth';
import { rateLimit } from '@/lib/ratelimit';
import { importFromSheet } from '@/lib/sheets';
import { areaSchema, categorySchema, citySchema, eventTypeSchema, listingSchema } from '@/lib/validation';
import { deriveStatus, validateStatusChange } from '@/lib/verification';
import { slugify } from '@/lib/utils';
import { zodFieldErrors } from '@/lib/http';

export type FormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };

const str = (fd: FormData, k: string) => String(fd.get(k) ?? '');

// ───────────── auth ─────────────
export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, 'email').trim().toLowerCase();
  const password = str(fd, 'password');
  if (!email || !password) return { error: 'Enter your email and password.' };
  const rl = rateLimit(`login:${email}`, 6, 15 * 60_000);
  if (!rl.ok) return { error: `Too many attempts. Try again in ${Math.ceil(rl.retryAfter / 60)} minutes.` };
  if (!(await loginAdmin(email, password))) return { error: 'Incorrect email or password.' };
  redirect('/admin');
}

export async function logoutAction() {
  await logoutAdmin();
  redirect('/admin/login');
}

// ───────────── helpers ─────────────
async function uniqueSlug(base: string, excludeId?: string) {
  const root = slugify(base) || 'listing';
  let slug = root;
  for (let i = 2; i < 200; i++) {
    const clash = await db.listing.findFirst({ where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) }, select: { id: true } });
    if (!clash) return slug;
    slug = `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}

const okUrl = (u: string) => u.startsWith('https://') || u.startsWith('http://') || u.startsWith('/uploads/');

async function log(listingId: string | null, actor: string, action: string, detail?: string) {
  await db.activityLog.create({ data: { listingId, actor, action, detail } });
}

// ───────────── listings ─────────────
export async function saveListingAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = str(fd, 'id') || undefined;
  const raw: Record<string, unknown> = Object.fromEntries(fd.entries());
  raw.eventTypeIds = fd.getAll('eventTypeIds').map(String);
  const parsed = listingSchema.safeParse(raw);
  if (!parsed.success) return { error: 'Please fix the highlighted fields.', fieldErrors: zodFieldErrors(parsed.error) };
  const d = parsed.data;
  const fe: Record<string, string> = {};

  const [category, city, area, existing] = await Promise.all([
    db.category.findUnique({ where: { id: d.categoryId } }),
    db.city.findUnique({ where: { id: d.cityId } }),
    d.areaId ? db.area.findUnique({ where: { id: d.areaId } }) : null,
    id ? db.listing.findUnique({ where: { id } }) : null,
  ]);
  if (!category) fe.categoryId = 'Choose a category';
  else if (d.kind === 'VENUE' && !category.isVenue) fe.categoryId = 'Venues must use the Function halls & venues category';
  else if (d.kind === 'VENDOR' && category.isVenue) fe.categoryId = 'Choose a service category (not Function halls)';
  if (!city) fe.cityId = 'Choose a city';
  if (area && area.cityId !== d.cityId) fe.areaId = 'This area belongs to a different city';
  for (const u of [...d.images, d.coverImage].filter(Boolean) as string[]) if (!okUrl(u)) { fe.images = 'Images must be https:// links or uploaded files'; break; }
  const checks = { contactVerified: d.contactVerified, ownerVerified: d.ownerVerified, locationVerified: d.locationVerified, photosVerified: d.photosVerified, documentsVerified: d.documentsVerified };
  const vStatus = d.verificationStatus === 'AUTO' ? deriveStatus(checks) : d.verificationStatus;
  const vErr = validateStatusChange(vStatus, checks);
  if (vErr) fe.verificationStatus = vErr;
  if (id && !existing) return { error: 'This listing no longer exists.' };
  if (Object.keys(fe).length) return { error: 'Please fix the highlighted fields.', fieldErrors: fe };

  const slug = d.slug ? await uniqueSlug(d.slug, id) : existing?.slug ?? (await uniqueSlug(d.name));
  const data: Prisma.ListingUncheckedCreateInput = {
    kind: d.kind, name: d.name, slug, tagline: d.tagline, description: d.description, categoryId: d.categoryId, cityId: d.cityId, areaId: d.areaId ?? null,
    address: d.address, pincode: d.pincode, latitude: d.latitude ?? null, longitude: d.longitude ?? null, googleMapsUrl: d.googleMapsUrl,
    ownerName: d.ownerName, contactPhone: d.contactPhone, whatsapp: d.whatsapp, email: d.email, website: d.website, instagram: d.instagram, facebook: d.facebook, youtube: d.youtube,
    coverImage: d.coverImage ?? null, images: d.images, priceMin: d.priceMin ?? null, priceMax: d.priceMax ?? null, priceUnit: d.priceUnit, priceNote: d.priceNote,
    services: d.services, yearsInBusiness: d.yearsInBusiness ?? null, status: d.status, verificationStatus: vStatus, ...checks,
    verifiedAt: vStatus === 'VERIFIED' ? existing?.verifiedAt ?? new Date() : null, verificationNotes: d.verificationNotes, internalNotes: d.internalNotes,
    isFeatured: d.isFeatured, isSample: d.isSample, publishedAt: d.status === 'APPROVED' ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null,
  };
  const venue = {
    capacityMin: d.capacityMin ?? null, capacityMax: d.capacityMax ?? null, seatingCapacity: d.seatingCapacity ?? null, acType: d.acType, hasParking: d.hasParking, parkingCapacity: d.parkingCapacity ?? null,
    cateringPolicy: d.cateringPolicy, hasRooms: d.hasRooms, roomCount: d.roomCount ?? null, hasStage: d.hasStage, hasGenerator: d.hasGenerator, hasBridalRoom: d.hasBridalRoom,
    hasOpenLawn: d.hasOpenLawn, facilities: d.facilities, rules: d.rules ?? null,
  };

  const saved = await db.$transaction(async (tx) => {
    const l = id
      ? await tx.listing.update({ where: { id }, data: { ...data, eventTypes: { set: d.eventTypeIds.map((x) => ({ id: x })) } } })
      : await tx.listing.create({ data: { ...data, eventTypes: { connect: d.eventTypeIds.map((x) => ({ id: x })) } } });
    if (d.kind === 'VENUE') await tx.venueDetails.upsert({ where: { listingId: l.id }, update: venue, create: { listingId: l.id, ...venue } });
    else await tx.venueDetails.deleteMany({ where: { listingId: l.id } });
    return l;
  });

  const changes: string[] = [];
  if (!existing) changes.push('created');
  else {
    if (existing.status !== saved.status) changes.push(`status ${existing.status} → ${saved.status}`);
    if (existing.verificationStatus !== saved.verificationStatus) changes.push(`verification ${existing.verificationStatus} → ${saved.verificationStatus}`);
  }
  await log(saved.id, admin.email, existing ? 'updated' : 'created', changes.join('; ') || undefined);
  redirect(`/admin/listings/${saved.id}?saved=1`);
}

export async function deleteListingAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = str(fd, 'id');
  const l = await db.listing.findUnique({ where: { id }, select: { name: true } });
  if (!l) redirect('/admin/listings');
  await db.listing.delete({ where: { id } });
  await log(null, admin.email, 'deleted listing', l.name);
  redirect('/admin/listings?deleted=1');
}

/** Inline verification-queue update (checks + status) without opening the full editor. */
export async function quickVerifyAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = str(fd, 'id');
  const checks = {
    contactVerified: fd.get('contactVerified') === 'on', ownerVerified: fd.get('ownerVerified') === 'on', locationVerified: fd.get('locationVerified') === 'on',
    photosVerified: fd.get('photosVerified') === 'on', documentsVerified: fd.get('documentsVerified') === 'on',
  };
  const requested = str(fd, 'verificationStatus') || 'AUTO';
  const status = requested === 'AUTO' ? deriveStatus(checks) : (requested as ReturnType<typeof deriveStatus> | 'IN_PROGRESS' | 'REJECTED');
  const err = validateStatusChange(status, checks);
  if (err) redirect(`/admin/verification?error=${encodeURIComponent(err)}`);
  const prev = await db.listing.findUnique({ where: { id }, select: { verifiedAt: true, verificationStatus: true } });
  if (!prev) redirect('/admin/verification');
  await db.listing.update({ where: { id }, data: { ...checks, verificationStatus: status, verifiedAt: status === 'VERIFIED' ? prev.verifiedAt ?? new Date() : null, verificationNotes: str(fd, 'verificationNotes').slice(0, 1500) || null } });
  await log(id, admin.email, 'verification updated', `${prev.verificationStatus} → ${status}`);
  redirect('/admin/verification?saved=1');
}

// ───────────── vendor applications ─────────────
export async function importSheetAction(): Promise<FormState> {
  await requireAdmin();
  try {
    const r = await importFromSheet();
    revalidatePath('/admin/applications');
    return { ok: true, message: `Read ${r.total} rows — ${r.created} new, ${r.skipped} already imported, ${r.invalid} skipped (no business name).` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Import failed.' };
  }
}

export async function setApplicationStatusAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = str(fd, 'id');
  const status = str(fd, 'status') as 'NEW' | 'IN_REVIEW' | 'NEEDS_INFO' | 'APPROVED' | 'REJECTED';
  if (!['NEW', 'IN_REVIEW', 'NEEDS_INFO', 'APPROVED', 'REJECTED'].includes(status)) redirect('/admin/applications');
  await db.vendorApplication.update({ where: { id }, data: { status, reviewNote: str(fd, 'reviewNote').slice(0, 1500) || null } });
  await log(null, admin.email, `application ${status.toLowerCase()}`, id);
  redirect('/admin/applications?saved=1');
}

/** Turns an application into a DRAFT listing (never auto-published, never auto-verified) and opens it for editing. */
export async function createListingFromApplicationAction(fd: FormData) {
  const admin = await requireAdmin();
  const app = await db.vendorApplication.findUnique({ where: { id: str(fd, 'id') } });
  if (!app) redirect('/admin/applications');
  if (app.listingId) redirect(`/admin/listings/${app.listingId}`);
  const [cities, areas, categories] = await Promise.all([db.city.findMany(), db.area.findMany(), db.category.findMany()]);
  const norm = (s?: string | null) => (s ?? '').toLowerCase().trim();
  const city = cities.find((c) => norm(c.name) === norm(app.cityText)) ?? cities.find((c) => c.isActive) ?? cities[0];
  const area = areas.find((a) => a.cityId === city.id && norm(a.name) === norm(app.areaText));
  const catText = norm(app.categoryText);
  const category = categories.find((c) => catText && (norm(c.name) === catText || catText.includes(c.slug.replace(/-/g, ' ')) || catText.includes(norm(c.name).split(' ')[0]))) ?? categories.find((c) => !c.isVenue)!;
  const isVenue = category.isVenue || /hall|venue|banquet|lawn|mangal/.test(catText);
  const venueCat = categories.find((c) => c.isVenue)!;
  const phone = app.phone ?? undefined;
  const listing = await db.listing.create({
    data: {
      kind: isVenue ? 'VENUE' : 'VENDOR', name: app.businessName, slug: await uniqueSlug(`${app.businessName}-${area?.name ?? city.name}`), categoryId: isVenue ? venueCat.id : category.id,
      cityId: city.id, areaId: area?.id, address: app.address, googleMapsUrl: app.mapsUrl && /^https?:\/\//.test(app.mapsUrl) ? app.mapsUrl : null, ownerName: app.ownerName, contactPhone: phone, whatsapp: app.whatsapp,
      email: app.email, images: app.photoLinks.filter(okUrl), priceNote: app.priceRange, description: app.details, status: 'PENDING_REVIEW', verificationStatus: 'IN_PROGRESS',
      internalNotes: `Created from application ${app.id}. Social: ${app.socialLinks ?? '-'}. Proofs: ${app.proofsNotes ?? '-'}.`,
      ...(isVenue ? { venue: { create: {} } } : {}),
    },
  });
  await db.vendorApplication.update({ where: { id: app.id }, data: { listingId: listing.id, status: 'IN_REVIEW' } });
  await log(listing.id, admin.email, 'created from application', app.id);
  redirect(`/admin/listings/${listing.id}?saved=1`);
}

// ───────────── enquiries ─────────────
export async function setEnquiryStatusAction(fd: FormData) {
  const admin = await requireAdmin();
  const status = str(fd, 'status') as 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CONFIRMED' | 'CLOSED' | 'SPAM';
  if (!['NEW', 'CONTACTED', 'QUALIFIED', 'CONFIRMED', 'CLOSED', 'SPAM'].includes(status)) redirect('/admin/enquiries');
  await db.enquiry.update({ where: { id: str(fd, 'id') }, data: { status, adminNotes: str(fd, 'adminNotes').slice(0, 1500) || null } });
  await log(null, admin.email, `enquiry ${status.toLowerCase()}`, str(fd, 'id'));
  redirect(`/admin/enquiries?${new URLSearchParams({ status: str(fd, 'filter'), saved: '1' }).toString()}`);
}

// ───────────── taxonomy & locations ─────────────
async function guarded<T>(fn: () => Promise<T>): Promise<FormState> {
  try { await fn(); return { ok: true, message: 'Saved.' }; }
  catch (e) {
    const msg = e instanceof Error ? e.message : 'Could not save.';
    return { error: /Unique constraint/i.test(msg) ? 'That name/slug already exists.' : msg };
  }
}
function parseOr<T>(r: { success: true; data: T } | { success: false; error: import('zod').ZodError }): { data: T } | { state: FormState } {
  return r.success ? { data: r.data } : { state: { error: 'Please fix the highlighted fields.', fieldErrors: zodFieldErrors(r.error) } };
}

export async function saveCityAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parseOr(citySchema.safeParse(Object.fromEntries(fd.entries())));
  if ('state' in p) return p.state;
  const d = p.data, id = str(fd, 'id');
  const data = { name: d.name, slug: d.slug || slugify(d.name), state: d.state, isActive: d.isActive, sortOrder: d.sortOrder ?? 0 };
  return guarded(async () => { id ? await db.city.update({ where: { id }, data }) : await db.city.create({ data }); revalidatePath('/admin/locations'); });
}
export async function saveAreaAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parseOr(areaSchema.safeParse(Object.fromEntries(fd.entries())));
  if ('state' in p) return p.state;
  const d = p.data, id = str(fd, 'id');
  const data = { cityId: d.cityId, name: d.name, slug: slugify(d.name), pincode: d.pincode, isActive: d.isActive, sortOrder: d.sortOrder ?? 0 };
  return guarded(async () => { id ? await db.area.update({ where: { id }, data }) : await db.area.create({ data }); revalidatePath('/admin/locations'); });
}
export async function deleteLocationAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, 'id');
  if (str(fd, 'type') === 'city') {
    if (await db.listing.count({ where: { cityId: id } })) redirect('/admin/locations?error=' + encodeURIComponent('This city still has listings. Deactivate it instead.'));
    await db.city.delete({ where: { id } });
  } else {
    if (await db.listing.count({ where: { areaId: id } })) redirect('/admin/locations?error=' + encodeURIComponent('This area still has listings. Deactivate it instead.'));
    await db.area.delete({ where: { id } });
  }
  redirect('/admin/locations?saved=1');
}

export async function saveCategoryAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parseOr(categorySchema.safeParse(Object.fromEntries(fd.entries())));
  if ('state' in p) return p.state;
  const d = p.data, id = str(fd, 'id');
  const data = { name: d.name, slug: d.slug || slugify(d.name), icon: d.icon, description: d.description, isActive: d.isActive, sortOrder: d.sortOrder ?? 0 };
  return guarded(async () => { id ? await db.category.update({ where: { id }, data }) : await db.category.create({ data }); });
}
export async function deleteCategoryAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, 'id');
  const c = await db.category.findUnique({ where: { id } });
  if (!c || c.isVenue) redirect('/admin/categories?error=' + encodeURIComponent('The venues category cannot be deleted.'));
  if (await db.listing.count({ where: { categoryId: id } })) redirect('/admin/categories?error=' + encodeURIComponent('Listings use this category. Deactivate it instead.'));
  await db.category.delete({ where: { id } });
  redirect('/admin/categories?saved=1');
}

export async function saveEventTypeAction(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const p = parseOr(eventTypeSchema.safeParse(Object.fromEntries(fd.entries())));
  if ('state' in p) return p.state;
  const d = p.data, id = str(fd, 'id');
  const data = { name: d.name, slug: d.slug || slugify(d.name), icon: d.icon, description: d.description, isActive: d.isActive, sortOrder: d.sortOrder ?? 0 };
  const categoryIds = fd.getAll('categoryIds').map(String);
  const essentialIds = new Set(fd.getAll('essentialIds').map(String));
  return guarded(async () => {
    await db.$transaction(async (tx) => {
      const e = id ? await tx.eventType.update({ where: { id }, data }) : await tx.eventType.create({ data });
      if (id) {
        await tx.eventTypeCategory.deleteMany({ where: { eventTypeId: e.id } });
        const cats = await tx.category.findMany({ where: { id: { in: categoryIds } }, orderBy: { sortOrder: 'asc' } });
        await tx.eventTypeCategory.createMany({ data: cats.map((c, i) => ({ eventTypeId: e.id, categoryId: c.id, priority: i + 1, essential: essentialIds.has(c.id) })) });
      }
    });
  });
}
export async function deleteEventTypeAction(fd: FormData) {
  await requireAdmin();
  await db.eventType.delete({ where: { id: str(fd, 'id') } });
  redirect('/admin/event-types?saved=1');
}
