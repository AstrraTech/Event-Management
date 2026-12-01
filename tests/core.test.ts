import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPriceRange, normalizeIndianMobile, slugify, whatsappLink, formatINRShort } from '../src/lib/utils';
import { deriveStatus, validateStatusChange, publicBadge, missingRequiredChecks } from '../src/lib/verification';
import { parseCSV, mapRow, mapHeaders, fingerprint } from '../src/lib/sheets';
import { splitBudget } from '../src/lib/plan';
import { enquirySchema, vendorApplicationSchema, planSchema, listingSchema } from '../src/lib/validation';

test('phone normalisation', () => {
  assert.equal(normalizeIndianMobile('+91 98765-43210'), '9876543210');
  assert.equal(normalizeIndianMobile('09876543210'), '9876543210');
  assert.equal(normalizeIndianMobile('12345'), null);
  assert.equal(normalizeIndianMobile('5876543210'), null);
  assert.equal(whatsappLink('9876543210', 'hi there'), 'https://wa.me/919876543210?text=hi%20there');
  assert.equal(whatsappLink('abc'), null);
});

test('price & slug formatting', () => {
  assert.equal(formatINRShort(150000), '₹1.5L');
  assert.equal(formatPriceRange(90000, 180000, 'PER_EVENT'), '₹90K – ₹1.8L per event');
  assert.equal(formatPriceRange(null, null), 'Price on request');
  assert.equal(formatPriceRange(450, null, 'PER_PLATE'), 'From ₹450 per plate');
  assert.equal(slugify('Shree Ganesh Mangal Karyalay & Lawns!'), 'shree-ganesh-mangal-karyalay-and-lawns');
});

test('verification rules: Verified needs every required check', () => {
  const none = { contactVerified: false, ownerVerified: false, locationVerified: false, photosVerified: false, documentsVerified: false };
  assert.equal(deriveStatus(none), 'UNVERIFIED');
  assert.equal(deriveStatus({ ...none, contactVerified: true }), 'PARTIALLY_VERIFIED');
  const four = { ...none, contactVerified: true, ownerVerified: true, locationVerified: true, photosVerified: true };
  assert.equal(deriveStatus(four), 'VERIFIED');
  assert.ok(validateStatusChange('VERIFIED', { ...four, photosVerified: false })?.includes('Photos'));
  assert.equal(validateStatusChange('VERIFIED', four), null);
  assert.deepEqual(missingRequiredChecks(none).length, 4);
  assert.equal(publicBadge({ verificationStatus: 'UNVERIFIED', ...none }).label, 'Not yet verified');
  assert.equal(publicBadge({ verificationStatus: 'PARTIALLY_VERIFIED', ...none, contactVerified: true }).label, '1 of 5 checks done');
  assert.equal(publicBadge({ verificationStatus: 'VERIFIED', ...four }).label, 'Verified');
});

test('csv parsing + google form header mapping', () => {
  const csv = 'Timestamp,Business Name,Owner Name,Contact Number,WhatsApp Number,Email Address,City,Area,Address,Google Maps Location Link,Category / Service,Price Range,Photos,Social Media Links,Business Proofs,Other Information\n' +
    '12/31/2025 14:05:09,"Hall, with comma",Ravi,+91 98765 43210,,a@b.co,Pune,Kothrud,"12 Main\nRoad",https://maps.app.goo.gl/x,Function Hall,50k-1L,https://x.com/1.jpg https://x.com/2.jpg,insta,GST,"says ""hi"""\n';
  const rows = parseCSV(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[1][1], 'Hall, with comma');
  assert.equal(rows[1][8], '12 Main\nRoad');
  const m = mapRow(rows[0], rows[1])!;
  assert.equal(m.app.businessName, 'Hall, with comma');
  assert.equal(m.app.phone, '9876543210');
  assert.equal(m.app.whatsapp, undefined);
  assert.equal(m.app.areaText, 'Kothrud');
  assert.equal(m.app.cityText, 'Pune');
  assert.equal(m.app.photoLinks.length, 2);
  assert.equal(m.app.details, 'says "hi"');
  assert.ok(mapHeaders(rows[0]).mapsUrl !== undefined);
  assert.equal(fingerprint('t', m.app), fingerprint('t', m.app));
  assert.equal(mapRow(rows[0], ['', '', ''])?.app, undefined);
});

test('budget split', () => {
  const s = splitBudget([{ slug: 'a', weight: 30 }, { slug: 'b', weight: 10 }], 400000);
  assert.equal(s.a, 300000); assert.equal(s.b, 100000);
  assert.deepEqual(splitBudget([], 100000), {});
});

test('enquiry validation', () => {
  const ok = { name: 'Asha', phone: '98765 43210', consent: true, website: '' };
  const r = enquirySchema.safeParse(ok); assert.ok(r.success); assert.equal(r.data.phone, '9876543210');
  assert.ok(!enquirySchema.safeParse({ ...ok, phone: '123' }).success);
  assert.ok(!enquirySchema.safeParse({ ...ok, consent: false }).success);
  assert.ok(!enquirySchema.safeParse({ ...ok, website: 'http://spam' }).success);
  assert.ok(!enquirySchema.safeParse({ ...ok, eventDate: '2020-01-01' }).success);
  assert.ok(enquirySchema.safeParse({ ...ok, guestCount: '250', budget: '', email: '' }).success);
});

test('vendor application + plan validation', () => {
  const v = { businessName: 'X Caterers', ownerName: 'Ravi', phone: '9876543210', city: 'Pune', address: '12 Main Road', category: 'Catering', consent: true, website: '' };
  assert.ok(vendorApplicationSchema.safeParse(v).success);
  assert.ok(!vendorApplicationSchema.safeParse({ ...v, mapsUrl: 'not a url' }).success);
  assert.ok(planSchema.safeParse({ eventTypeId: 'abcdef', cityId: 'abcdef', guestCount: '300' }).success);
  assert.ok(!planSchema.safeParse({ eventTypeId: 'abcdef', cityId: 'abcdef', guestCount: '0' }).success);
});

test('listing schema: approval needs contact, price ordering', () => {
  const base = { kind: 'VENDOR', name: 'Test Decor', categoryId: 'c'.repeat(8), cityId: 'c'.repeat(8), priceUnit: 'PER_EVENT', status: 'APPROVED', verificationStatus: 'AUTO', areaId: 'a'.repeat(8) } as const;
  const r = listingSchema.safeParse(base);
  assert.ok(!r.success && r.error.issues.some((i) => i.path[0] === 'contactPhone'));
  assert.ok(listingSchema.safeParse({ ...base, contactPhone: '9876543210' }).success);
  assert.ok(listingSchema.safeParse({ ...base, isSample: 'on' }).success);
  assert.ok(!listingSchema.safeParse({ ...base, contactPhone: '9876543210', priceMin: '500', priceMax: '100' }).success);
});
