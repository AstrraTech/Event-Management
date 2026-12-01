/* End-to-end smoke test. Run against a running server:  BASE_URL=http://localhost:3000 npm run test:e2e
   Requires the seeded database (npm run db:seed) and the same .env (DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD).
   It drives real HTTP requests, including admin server-action form posts, and cleans up the data it creates. */
import 'dotenv/config';
import { Pool } from 'pg';

const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
let passed = 0, failed = 0;
const cookieJar = new Map<string, string>();
// Each run pretends to be a different visitor so the (intentional) rate limits don't affect repeated runs.
const RUN_IP = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const cookie = () => [...cookieJar].map(([k, v]) => `${k}=${v}`).join('; ');

function check(name: string, ok: boolean, extra = '') {
  if (ok) { passed++; console.log(`  ✔ ${name}`); } else { failed++; console.log(`  ✘ ${name} ${extra}`); }
}
const absorb = (res: Response) => {
  for (const c of res.headers.getSetCookie?.() ?? []) { const [kv] = c.split(';'); const i = kv.indexOf('='); cookieJar.set(kv.slice(0, i), kv.slice(i + 1)); }
};
async function get(path: string, opts: RequestInit = {}) {
  const res = await fetch(BASE + path, { redirect: 'manual', ...opts, headers: { cookie: cookie(), ...(opts.headers ?? {}) } });
  absorb(res);
  return res;
}
async function json(path: string, body: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': RUN_IP, ...headers }, body: JSON.stringify(body) });
  return { status: res.status, body: (await res.json().catch(() => ({}))) as Record<string, any> };
}
const unesc = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/** Submits a server-action form exactly like a no-JS browser: GET the page, copy the form's hidden inputs, POST multipart. */
async function submitForm(path: string, match: (formHtml: string) => boolean, values: Record<string, string | string[]>) {
  const html = await (await get(path)).text();
  const form = [...html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)].map((m) => m[1]).find(match);
  if (!form) throw new Error(`form not found on ${path}`);
  const fd = new FormData();
  for (const m of form.matchAll(/<input\b[^>]*>/g)) {
    const tag = m[0];
    if (!/type="hidden"/.test(tag)) continue;
    const name = tag.match(/name="([^"]*)"/)?.[1]; const val = tag.match(/value="([^"]*)"/)?.[1] ?? '';
    if (name && !(name in values)) fd.append(unesc(name), unesc(val));
  }
  for (const [k, v] of Object.entries(values)) for (const x of Array.isArray(v) ? v : [v]) fd.append(k, x);
  const res = await fetch(BASE + path, { method: 'POST', body: fd, redirect: 'manual', headers: { cookie: cookie(), origin: BASE } });
  absorb(res);
  const text = res.status === 200 ? await res.text() : '';
  return { status: res.status, location: res.headers.get('location') ?? '', text };
}

async function cleanup() {
  const q = (sql: string, p: unknown[] = []) => pool.query(sql, p);
  await q(`delete from "Listing" where name='Smoke Test Hall' or name='Smoke Test Caterers'`);
  await q(`delete from "Enquiry" where name in ('Test Asha','Test General')`);
  await q(`delete from "VendorApplication" where "businessName"='Smoke Test Caterers'`);
  await q(`delete from "PlanRequest" where "guestCount"=300`);
  await q(`delete from "Category" where slug='smoke-category'`);
  await q(`delete from "City" where slug='smoketown'`);
}

async function main() {
  await cleanup();
  console.log(`Smoke test → ${BASE}`);

  console.log('\nPublic pages');
  const q = async (sql: string, p: unknown[] = []) => (await pool.query(sql, p)).rows;
  const [venue] = await q(`select slug from "Listing" where kind='VENUE' and status='APPROVED' limit 1`);
  const [vendor] = await q(`select slug from "Listing" where kind='VENDOR' and status='APPROVED' limit 1`);
  const pages = ['/', '/venues', '/services', '/services/catering', '/cities', '/cities/pune', '/cities/pune/area/kothrud', '/cities/pune/category/decoration', '/cities/pune/category/function-halls',
    '/events/wedding', '/explore?city=pune&area=kothrud&event=wedding', '/plan', '/list-your-business', '/about', '/contact', '/privacy', '/terms', '/sitemap.xml', '/robots.txt',
    `/venues/${venue?.slug}`, `/vendors/${vendor?.slug}`, '/venues?city=pune&guests=500&ac=AC&parking=1&budgetMax=300000&sort=price_asc', '/services?category=catering&event=wedding&q=sample', '/api/health'];
  for (const p of pages) { const r = await get(p); check(`GET ${p} → 200`, r.status === 200, `(got ${r.status})`); }
  check('unknown venue → 404', (await get('/venues/does-not-exist')).status === 404);
  check('unknown category → 404', (await get('/services/nope')).status === 404);
  check('inactive city page shows coming soon', (await (await get('/cities/mumbai')).text()).includes('coming soon'));
  const home = await (await get('/')).text();
  check('home has USP headline', home.includes('Everything you need to plan a function, in one place.'));
  check('home city selector lists Pune', home.includes('Pune'));
  const venuePage = await (await get(`/venues/${venue.slug}`)).text();
  check('sample venue page is labelled + noindex', venuePage.includes('Sample listing') && /noindex/.test(venuePage));
  check('sample venue never claims "Verified"', !/>Verified</.test(venuePage) && venuePage.includes('Not yet verified'));
  check('venue page has map iframe + enquiry form', venuePage.includes('<iframe') && venuePage.includes('Request an enquiry'));

  console.log('\nSearch & filters');
  const cap = await (await get('/api/listings?kind=VENUE&guests=900')).json() as any;
  check('guests=900 only returns halls with capacity ≥ 900', cap.total >= 1 && cap.items.every((i: any) => i.capacityMax >= 900), JSON.stringify(cap.items?.map((i: any) => i.capacityMax)));
  const area = await (await get('/api/listings?city=pune&area=kothrud')).json() as any;
  check('area filter works', area.total >= 1 && area.items.every((i: any) => i.area === 'Kothrud'));
  const cat = await (await get('/api/listings?category=catering')).json() as any;
  check('category filter works', cat.total >= 1 && cat.items.every((i: any) => i.category === 'Catering'));
  const ev = await (await get('/api/listings?event=thread-ceremony')).json() as any;
  check('event type filter works', ev.total >= 1);
  const bud = await (await get('/api/listings?kind=VENUE&budgetMax=50000')).json() as any;
  check('budget filter works (venue min price ≤ 50k)', bud.items.every((i: any) => i.priceMin == null || i.priceMin <= 50000));
  const ver = await (await get('/api/listings?verified=1')).json() as any;
  check('verified-only returns none while nothing is verified', ver.total === 0);
  check('areas API', ((await (await get('/api/areas?city=pune')).json()) as any).areas.length >= 20);

  console.log('\nEnquiry API');
  const [{ id: listingId }] = await q(`select id from "Listing" where slug=$1`, [venue.slug]);
  const good = { listingId, name: 'Test Asha', phone: '98765 43210', email: 'asha@example.com', guestCount: '250', budget: '300000', message: 'smoke-test enquiry', consent: true, website: '' };
  let r = await json('/api/enquiries', good);
  check('valid enquiry → 201', r.status === 201 && r.body.ok, JSON.stringify(r.body));
  const [row] = await q(`select * from "Enquiry" where id=$1`, [r.body.id]);
  check('enquiry stored with normalised phone, NEW status, hashed IP', row?.phone === '9876543210' && row.status === 'NEW' && row.ipHash && row.ipHash.length === 24);
  r = await json('/api/enquiries', { ...good, phone: '123' }); check('bad phone → 422 with field error', r.status === 422 && !!r.body.fieldErrors?.phone);
  r = await json('/api/enquiries', { ...good, consent: false }); check('missing consent → 422', r.status === 422 && !!r.body.fieldErrors?.consent);
  r = await json('/api/enquiries', { ...good, website: 'http://spam.example' }); check('honeypot → rejected', r.status === 422);
  r = await json('/api/enquiries', { ...good, listingId: 'nonexistent_id_123' }); check('unknown listing → 404', r.status === 404);
  r = await json('/api/enquiries', good, { Origin: 'https://evil.example' }); check('cross-origin POST → 403', r.status === 403);
  const gen = await json('/api/enquiries', { type: 'GENERAL', name: 'Test General', phone: '9123456789', message: 'general smoke', consent: true, website: '' });
  check('general enquiry (no listing) → 201', gen.status === 201);

  {
    const ip = { 'x-forwarded-for': `203.0.113.${Math.floor(Math.random() * 250)}` };
    const codes: number[] = [];
    for (let i = 0; i < 10; i++) codes.push((await json('/api/enquiries', { ...good, phone: '1' }, ip)).status);
    check('rate limiter: repeated enquiries from one IP get 429', codes.includes(429) && codes[0] === 422, codes.join(','));
  }

  console.log('\nPlan My Function API');
  const [{ id: eventTypeId }] = await q(`select id from "EventType" where slug='wedding'`);
  const [{ id: cityId }] = await q(`select id from "City" where slug='pune'`);
  const [{ id: inactiveCity }] = await q(`select id from "City" where slug='mumbai'`);
  let p = await json('/api/plan', { eventTypeId, cityId, guestCount: '300', budget: '1500000' });
  const names = (p.body.checklist ?? []).map((c: any) => c.name);
  check('wedding checklist has all key services', p.status === 200 && ['Function halls & venues', 'Catering', 'Decoration', 'Photography & videography', 'Makeup artists', 'DJ & sound systems', 'Travel & transportation', 'Hotels & accommodation'].every((n) => names.includes(n)), names.join(','));
  check('checklist includes listing counts + essential flags', p.body.checklist.some((c: any) => c.count > 0) && p.body.checklist.some((c: any) => c.essential));
  check('plan saved to DB', (await q(`select count(*)::int n from "PlanRequest" where "guestCount"=300`))[0].n >= 1);
  p = await json('/api/plan', { eventTypeId, cityId: inactiveCity, guestCount: '300' }); check('inactive city rejected', p.status === 422);
  p = await json('/api/plan', { eventTypeId, cityId, guestCount: '0' }); check('zero guests rejected', p.status === 422);

  console.log('\nVendor registration API');
  const vend = { businessName: 'Smoke Test Caterers', ownerName: 'Ravi K', phone: '9988776655', email: 'r@example.com', city: 'Pune', area: 'Kothrud', address: '12 Test Road, Kothrud', category: 'Catering', mapsUrl: 'https://maps.app.goo.gl/abc', photoLinks: 'https://example.com/a.jpg\nhttps://example.com/b.jpg', consent: true, website: '' };
  r = await json('/api/vendor-applications', vend);
  check('vendor application → 201', r.status === 201, JSON.stringify(r.body));
  const [app] = await q(`select * from "VendorApplication" where id=$1`, [r.body.id]);
  check('application stored NEW with 2 photo links', app?.status === 'NEW' && app.photoLinks.length === 2 && app.source === 'WEBSITE_FORM');
  r = await json('/api/vendor-applications', { ...vend, phone: 'abc' }); check('invalid vendor phone → 422', r.status === 422);

  console.log('\nAdmin security');
  check('/admin redirects to login when signed out', (await get('/admin')).status === 307 && (await get('/admin')).headers.get('location')!.includes('/admin/login'));
  check('/admin/listings redirects too', (await get('/admin/listings')).status === 307);
  check('export is protected', (await get('/admin/export?type=enquiries')).status === 307);
  const up = new FormData(); up.append('file', new Blob([Buffer.from('x')], { type: 'image/png' }), 'x.png');
  check('upload API rejects anonymous', (await fetch(BASE + '/api/upload', { method: 'POST', body: up })).status === 401);
  check('login page renders', (await get('/admin/login')).status === 200);
  let l = await submitForm('/admin/login', (f) => f.includes('name="password"'), { email: process.env.ADMIN_EMAIL!, password: 'wrong-password' });
  check('wrong password rejected', l.status === 200 && l.text.includes('Incorrect email or password'));
  l = await submitForm('/admin/login', (f) => f.includes('name="password"'), { email: process.env.ADMIN_EMAIL!, password: process.env.ADMIN_PASSWORD! });
  check('correct password → redirect to /admin + session cookie', l.status === 303 && l.location.endsWith('/admin') && cookieJar.has('em_admin'), `${l.status} ${l.location}`);
  for (const p of ['/admin', '/admin/applications', '/admin/listings', '/admin/listings/new?kind=VENUE', '/admin/verification', '/admin/enquiries', '/admin/categories', '/admin/locations', '/admin/event-types'])
    check(`GET ${p} → 200 when signed in`, (await get(p)).status === 200);
  const csv = await get('/admin/export?type=enquiries'); const csvText = await csv.text();
  check('enquiries CSV export', csv.status === 200 && csvText.includes('Test Asha'));

  console.log('\nAdmin: create listing, validation, verification, publishing');
  const [{ id: venueCat }] = await q(`select id from "Category" where "isVenue"`);
  const [{ id: kothrud }] = await q(`select id from "Area" where slug='kothrud' and "cityId"=$1`, [cityId]);
  const [{ id: weddingId }] = [{ id: eventTypeId }];
  const base = { kind: 'VENUE', name: 'Smoke Test Hall', categoryId: venueCat, cityId, areaId: kothrud, address: '1 Test Lane', ownerName: 'Test Owner', contactPhone: '9000000001', whatsapp: '9000000001', priceMin: '70000', priceMax: '150000', priceUnit: 'PER_EVENT',
    capacityMin: '100', capacityMax: '350', acType: 'AC', cateringPolicy: 'BOTH', hasParking: 'on', parkingCapacity: '40', facilities: 'Stage, Lift', images: 'https://example.com/hall-1.jpg\nhttps://example.com/hall-2.jpg', eventTypeIds: [weddingId], status: 'DRAFT', verificationStatus: 'AUTO' };
  const newForm = (f: string) => f.includes('name="categoryId"');
  l = await submitForm('/admin/listings/new?kind=VENUE', newForm, { ...base, priceMin: '900000', priceMax: '100' });
  check('price min > max rejected', l.status === 200 && l.text.includes('Maximum price must be higher'));
  l = await submitForm('/admin/listings/new?kind=VENUE', newForm, { ...base, status: 'APPROVED', contactPhone: '', whatsapp: '' });
  check('approving without any contact number rejected', l.status === 200 && l.text.includes('Add a phone or WhatsApp'));
  l = await submitForm('/admin/listings/new?kind=VENUE', newForm, { ...base, verificationStatus: 'VERIFIED' });
  check('"Verified" without required checks rejected', l.status === 200 && l.text.includes('Cannot mark as Verified'));
  l = await submitForm('/admin/listings/new?kind=VENUE', newForm, { ...base, images: 'javascript:alert(1)' });
  check('unsafe image URL rejected', l.status === 200 && (l.text.includes('Each image must be') || l.text.includes('Images must be')));
  l = await submitForm('/admin/listings/new?kind=VENUE', newForm, base);
  const id = l.location.match(/listings\/([^?]+)/)?.[1];
  check('valid draft created → redirect to edit page', l.status === 303 && !!id, `${l.status} ${l.location}`);
  check('draft is NOT public', (await get('/venues/smoke-test-hall')).status === 404 && ((await (await get('/api/listings?q=Smoke Test Hall')).json()) as any).total === 0);
  const [dbl] = await q(`select l.*, v."capacityMax", v."hasParking", v.facilities from "Listing" l join "VenueDetails" v on v."listingId"=l.id where l.id=$1`, [id]);
  check('venue details + facilities + event link saved', dbl.capacityMax === 350 && dbl.hasParking && dbl.facilities.length === 2 && (await q(`select 1 from "_EventTypeToListing" where "B"=$1`, [id])).length === 1);

  const editForm = (f: string) => f.includes('name="categoryId"') && f.includes(`value="${id}"`);
  l = await submitForm(`/admin/listings/${id}`, editForm, { ...base, id: id!, status: 'APPROVED', contactVerified: 'on', ownerVerified: 'on', locationVerified: 'on', photosVerified: 'on', verificationStatus: 'AUTO' });
  check('approve + all checks → saved', l.status === 303, `${l.status}`);
  const [pub] = await q(`select status, "verificationStatus", "verifiedAt", "publishedAt" from "Listing" where id=$1`, [id]);
  check('status APPROVED, verification VERIFIED (auto), timestamps set', pub.status === 'APPROVED' && pub.verificationStatus === 'VERIFIED' && pub.verifiedAt && pub.publishedAt);
  const live = await get('/venues/smoke-test-hall'); const liveHtml = await live.text();
  check('approved listing is public with Verified badge and WhatsApp/call', live.status === 200 && liveHtml.includes('>Verified<') && liveHtml.includes('wa.me/919000000001') && liveHtml.includes('tel:+919000000001'));
  check('listing is not a sample and is indexable', !liveHtml.includes('placeholder content that shows how a listing looks') && !/noindex/.test(liveHtml));
  check('appears in search + sitemap', ((await (await get('/api/listings?verified=1')).json()) as any).total === 1 && (await (await get('/sitemap.xml')).text()).includes('smoke-test-hall'));
  l = await submitForm(`/admin/listings/${id}`, editForm, { ...base, id: id!, status: 'APPROVED', contactVerified: 'on', ownerVerified: 'on', verificationStatus: 'AUTO' });
  const [dem] = await q(`select "verificationStatus","verifiedAt" from "Listing" where id=$1`, [id]);
  check('removing checks demotes verification automatically', dem.verificationStatus === 'PARTIALLY_VERIFIED' && dem.verifiedAt === null);
  const lp = await (await get('/venues/smoke-test-hall')).text();
  check('public badge shows progress, not "Verified"', !lp.includes('>Verified<') && lp.includes('2 of 5 checks done'));

  console.log('\nAdmin: verification queue, enquiries, applications');
  const VQ = '/admin/verification?all=1';
  const vq = (f: string) => f.includes(`name="id" value="${id}"`) && f.includes('contactVerified');
  l = await submitForm(VQ, vq, { contactVerified: 'on', ownerVerified: 'on', locationVerified: 'on', verificationStatus: 'AUTO' });
  check('queue: three checks → still partial', (await q(`select "verificationStatus" s from "Listing" where id=$1`, [id]))[0].s === 'PARTIALLY_VERIFIED');
  l = await submitForm(VQ, vq, { contactVerified: 'on', ownerVerified: 'on', locationVerified: 'on', photosVerified: 'on', documentsVerified: 'on', verificationStatus: 'AUTO', verificationNotes: 'Called owner, visited hall' });
  const [qv] = await q(`select "verificationStatus" s, "documentsVerified" d, "verificationNotes" n from "Listing" where id=$1`, [id]);
  check('queue: all checks → VERIFIED with notes (notes stay private)', qv.s === 'VERIFIED' && qv.d && qv.n.includes('visited') && !(await (await get('/venues/smoke-test-hall')).text()).includes('visited hall'));
  l = await submitForm(VQ, vq, { contactVerified: 'on', verificationStatus: 'REJECTED' });
  check('queue: can mark rejected', (await q(`select "verificationStatus" s from "Listing" where id=$1`, [id]))[0].s === 'REJECTED' && (await (await get('/venues/smoke-test-hall')).text()).includes('Not verified'));

  const enqId = row.id;
  l = await submitForm('/admin/enquiries', (f) => f.includes(`name="id" value="${enqId}"`), { status: 'CONTACTED', adminNotes: 'Called back' });
  check('enquiry status + note updated', (await q(`select status, "adminNotes" n from "Enquiry" where id=$1`, [enqId]))[0].status === 'CONTACTED');
  check('enquiries filter page lists it', (await (await get('/admin/enquiries?status=CONTACTED')).text()).includes('Test Asha'));

  l = await submitForm('/admin/applications', (f) => f.includes(`name="id" value="${app.id}"`) && f.includes('Create') || (f.includes(`value="${app.id}"`) && !f.includes('name="status"')), {});
  const [after] = await q(`select "listingId", status from "VendorApplication" where id=$1`, [app.id]);
  check('application → draft listing (hidden, pending review, in progress, NOT verified)', !!after.listingId && after.status === 'IN_REVIEW');
  const [fromApp] = await q(`select kind, status, "verificationStatus" vs, "contactPhone", "isSample", "categoryId" from "Listing" where id=$1`, [after.listingId]);
  check('draft from application is safe', fromApp.status === 'PENDING_REVIEW' && fromApp.vs === 'IN_PROGRESS' && fromApp.contactPhone === '9988776655' && !fromApp.isSample);
  l = await submitForm('/admin/applications', (f) => f.includes(`name="id" value="${app.id}"`) && f.includes('name="status"'), { status: 'APPROVED', reviewNote: 'ok' });
  check('application approved', (await q(`select status from "VendorApplication" where id=$1`, [app.id]))[0].status === 'APPROVED');

  console.log('\nAdmin: master data');
  l = await submitForm('/admin/categories', (f) => f.includes('name="icon"') && !f.includes('name="id"'), { name: 'Smoke Category', icon: 'Gift', sortOrder: '99', isActive: 'on' });
  check('category created', (await q(`select 1 from "Category" where slug='smoke-category'`)).length === 1);
  l = await submitForm('/admin/locations', (f) => f.includes('name="state"') && !f.includes('name="id"'), { name: 'Smoketown', state: 'Maharashtra', sortOrder: '50', isActive: 'on' });
  check('city created', (await q(`select 1 from "City" where slug='smoketown'`)).length === 1);
  const cityPage = await get('/cities/smoketown');
  check('new live city page works', cityPage.status === 200);
  l = await submitForm('/admin/locations', (f) => f.includes('name="pincode"') && !f.includes('name="id"') && f.includes('Smoketown'), { cityId: (await q(`select id from "City" where slug='smoketown'`))[0].id, name: 'Test Nagar', pincode: '411099', sortOrder: '1', isActive: 'on' });
  check('area created', (await q(`select 1 from "Area" where slug='test-nagar'`)).length === 1);
  check('duplicate category slug rejected gracefully', (await submitForm('/admin/categories', (f) => f.includes('name="icon"') && !f.includes('name="id"'), { name: 'Smoke Category', icon: 'Gift', isActive: 'on' })).text.includes('already exists'));

  console.log('\nCleanup');
  await cleanup();
  check('cleanup done', (await q(`select count(*)::int n from "Listing" where name='Smoke Test Hall'`))[0].n === 0);
}

main().catch((e) => { console.error('\nFATAL', e); failed++; }).finally(async () => {
  await pool.end();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
});
