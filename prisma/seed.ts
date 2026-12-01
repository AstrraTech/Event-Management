/* Seeds reference data (cities, areas, event types, categories), the first admin, and — optionally — clearly-labelled SAMPLE listings.
   Safe to re-run: everything is upserted by slug/email. No real vendors, venues, reviews or verification claims are created. */
import 'dotenv/config';
import { PrismaClient, type ListingKind, type PriceUnit } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const CITIES = [
  { name: 'Pune', slug: 'pune', lat: 18.5204, lng: 73.8567, isActive: true },
  { name: 'Mumbai', slug: 'mumbai', lat: 19.076, lng: 72.8777, isActive: false },
  { name: 'Nashik', slug: 'nashik', lat: 19.9975, lng: 73.7898, isActive: false },
  { name: 'Nagpur', slug: 'nagpur', lat: 21.1458, lng: 79.0882, isActive: false },
  { name: 'Kolhapur', slug: 'kolhapur', lat: 16.705, lng: 74.2433, isActive: false },
];

const PUNE_AREAS = [
  'Kothrud', 'Baner', 'Aundh', 'Wakad', 'Hinjewadi', 'Hadapsar', 'Magarpatta', 'Kharadi', 'Viman Nagar', 'Shivajinagar',
  'Deccan Gymkhana', 'Camp', 'Swargate', 'Sinhagad Road', 'Warje', 'Katraj', 'Kondhwa', 'Bibwewadi', 'Pashan', 'Yerwada',
  'Wagholi', 'Undri', 'Pimpri', 'Chinchwad', 'Nigdi', 'Akurdi', 'Bhosari', 'Moshi', 'Pune Station', 'Sadashiv Peth',
];

const EVENT_TYPES = [
  { name: 'Wedding', slug: 'wedding', icon: 'Heart', description: 'Full wedding celebrations — rituals, reception, guests from out of town.' },
  { name: 'Engagement / Sagai', slug: 'engagement', icon: 'Gem', description: 'Ring ceremonies and engagement functions.' },
  { name: 'Reception', slug: 'reception', icon: 'Wine', description: 'Evening receptions and cocktail dinners.' },
  { name: 'Haldi & Mehendi', slug: 'haldi-mehendi', icon: 'Flower2', description: 'Pre-wedding haldi, mehendi and sangeet.' },
  { name: 'Birthday party', slug: 'birthday', icon: 'Cake', description: 'Kids and adult birthday celebrations.' },
  { name: 'Baby shower / Godh bharai', slug: 'baby-shower', icon: 'Baby', description: 'Baby showers, godh bharai and naming ceremonies.' },
  { name: 'Anniversary', slug: 'anniversary', icon: 'Sparkles', description: 'Milestone anniversaries and family get-togethers.' },
  { name: 'Corporate event', slug: 'corporate', icon: 'Briefcase', description: 'Conferences, offsites, annual days and launches.' },
  { name: 'Thread ceremony / Munj', slug: 'thread-ceremony', icon: 'Flame', description: 'Upanayana and other traditional ceremonies.' },
  { name: 'Griha pravesh / Puja', slug: 'puja', icon: 'Home', description: 'Housewarming and religious functions.' },
  { name: 'Community gathering', slug: 'community', icon: 'Users', description: 'Social, cultural and community events.' },
];

// slug, name, icon, description, isVenue
const CATEGORIES: Array<[string, string, string, string, boolean?]> = [
  ['function-halls', 'Function halls & venues', 'Landmark', 'Banquet halls, lawns, mangal karyalayas and party venues.', true],
  ['catering', 'Catering', 'UtensilsCrossed', 'Caterers for weddings, parties and corporate events.'],
  ['decoration', 'Decoration', 'PartyPopper', 'Stage, mandap, entrance and theme decoration.'],
  ['photography-videography', 'Photography & videography', 'Camera', 'Wedding and event photographers, videographers and drone shoots.'],
  ['makeup-artists', 'Makeup artists', 'Brush', 'Bridal, party and engagement makeup artists.'],
  ['bridal-groom-services', 'Bridal & groom services', 'Shirt', 'Outfits on rent, styling, jewellery and groom services.'],
  ['dj-sound', 'DJ & sound systems', 'Music', 'DJs, sound, live bands and music systems.'],
  ['florists', 'Florists', 'Flower', 'Fresh flowers, garlands, varmala and floral decor.'],
  ['lighting', 'Lighting', 'Lightbulb', 'Event lighting, fairy lights, stage and architectural lighting.'],
  ['tent-furniture', 'Tent & furniture', 'Tent', 'Tents, shamianas, chairs, tables and mandap structures.'],
  ['travel-transport', 'Travel & transportation', 'Bus', 'Guest buses, cars, tempo travellers and baraat vehicles.'],
  ['hotels-accommodation', 'Hotels & accommodation', 'BedDouble', 'Rooms, lodges and guest houses for out-of-town guests.'],
  ['cakes-desserts', 'Cakes & desserts', 'CakeSlice', 'Custom cakes, dessert tables and sweets.'],
  ['invitation-printing', 'Invitation cards & printing', 'Mail', 'Wedding cards, digital invites, banners and printing.'],
  ['anchors-entertainment', 'Anchors & entertainment', 'Mic', 'Emcees, anchors, performers, magicians and games.'],
  ['event-planners', 'Event planners', 'ClipboardList', 'End-to-end planners and coordinators.'],
  ['mehendi-artists', 'Mehendi artists', 'Hand', 'Bridal and guest mehendi artists.'],
  ['pandit-ritual-services', 'Pandit & ritual services', 'Flame', 'Priests and ritual materials for ceremonies.'],
  ['band-dhol-baraat', 'Band, dhol & baraat', 'Drum', 'Dhol-tasha, bands, ghodi and baraat services.'],
  ['return-gifts', 'Return gifts', 'Gift', 'Return gifts and hampers for guests.'],
];

// Event type → [category slug, priority, essential]
const CHECKLISTS: Record<string, Array<[string, number, boolean]>> = {
  wedding: [['function-halls', 1, true], ['catering', 2, true], ['decoration', 3, true], ['photography-videography', 4, true], ['makeup-artists', 5, true], ['bridal-groom-services', 6, false], ['dj-sound', 7, true], ['florists', 8, true], ['lighting', 9, false], ['tent-furniture', 10, false], ['travel-transport', 11, true], ['hotels-accommodation', 12, true], ['cakes-desserts', 13, false], ['invitation-printing', 14, true], ['anchors-entertainment', 15, false], ['mehendi-artists', 16, false], ['pandit-ritual-services', 17, true], ['band-dhol-baraat', 18, false], ['return-gifts', 19, false], ['event-planners', 20, false]],
  engagement: [['function-halls', 1, true], ['catering', 2, true], ['decoration', 3, true], ['photography-videography', 4, true], ['makeup-artists', 5, true], ['florists', 6, false], ['dj-sound', 7, false], ['cakes-desserts', 8, false], ['invitation-printing', 9, false], ['anchors-entertainment', 10, false]],
  reception: [['function-halls', 1, true], ['catering', 2, true], ['decoration', 3, true], ['photography-videography', 4, true], ['dj-sound', 5, true], ['lighting', 6, true], ['florists', 7, false], ['makeup-artists', 8, false], ['anchors-entertainment', 9, false], ['cakes-desserts', 10, false], ['hotels-accommodation', 11, false], ['travel-transport', 12, false]],
  'haldi-mehendi': [['function-halls', 1, true], ['decoration', 2, true], ['florists', 3, true], ['mehendi-artists', 4, true], ['photography-videography', 5, true], ['catering', 6, true], ['dj-sound', 7, false], ['makeup-artists', 8, false]],
  birthday: [['function-halls', 1, true], ['catering', 2, true], ['decoration', 3, true], ['cakes-desserts', 4, true], ['photography-videography', 5, false], ['anchors-entertainment', 6, false], ['dj-sound', 7, false], ['return-gifts', 8, false], ['invitation-printing', 9, false]],
  'baby-shower': [['function-halls', 1, true], ['catering', 2, true], ['decoration', 3, true], ['photography-videography', 4, false], ['cakes-desserts', 5, false], ['florists', 6, false], ['anchors-entertainment', 7, false], ['return-gifts', 8, false], ['pandit-ritual-services', 9, false]],
  anniversary: [['function-halls', 1, true], ['catering', 2, true], ['decoration', 3, true], ['cakes-desserts', 4, true], ['photography-videography', 5, false], ['dj-sound', 6, false], ['florists', 7, false], ['anchors-entertainment', 8, false]],
  corporate: [['function-halls', 1, true], ['catering', 2, true], ['dj-sound', 3, true], ['lighting', 4, false], ['photography-videography', 5, true], ['anchors-entertainment', 6, false], ['travel-transport', 7, false], ['hotels-accommodation', 8, false], ['event-planners', 9, false], ['invitation-printing', 10, false], ['tent-furniture', 11, false]],
  'thread-ceremony': [['function-halls', 1, true], ['pandit-ritual-services', 2, true], ['catering', 3, true], ['decoration', 4, true], ['photography-videography', 5, false], ['invitation-printing', 6, false], ['florists', 7, false], ['tent-furniture', 8, false]],
  puja: [['pandit-ritual-services', 1, true], ['catering', 2, true], ['decoration', 3, false], ['florists', 4, true], ['tent-furniture', 5, false], ['function-halls', 6, false], ['photography-videography', 7, false]],
  community: [['function-halls', 1, true], ['catering', 2, true], ['tent-furniture', 3, true], ['dj-sound', 4, true], ['lighting', 5, false], ['anchors-entertainment', 6, false], ['decoration', 7, false], ['travel-transport', 8, false], ['photography-videography', 9, false]],
};

type SampleVenue = { n: string; area: string; min: number; max: number; price: [number, number]; ac: 'AC' | 'NON_AC' | 'BOTH'; parking: number | null; catering: 'IN_HOUSE_ONLY' | 'OUTSIDE_ALLOWED' | 'BOTH'; rooms: number | null; events: string[]; fac: string[] };
const SAMPLE_VENUES: SampleVenue[] = [
  { n: 'Sample Banquet Hall A', area: 'Kothrud', min: 100, max: 400, price: [90000, 180000], ac: 'AC', parking: 60, catering: 'BOTH', rooms: null, events: ['wedding', 'reception', 'engagement', 'birthday'], fac: ['Stage', 'Green rooms', 'Power backup', 'Lift'] },
  { n: 'Sample Lawn & Banquet B', area: 'Wakad', min: 200, max: 800, price: [150000, 350000], ac: 'BOTH', parking: 150, catering: 'OUTSIDE_ALLOWED', rooms: 12, events: ['wedding', 'reception', 'haldi-mehendi', 'corporate'], fac: ['Open lawn', 'Bridal room', 'Generator', 'Guest rooms'] },
  { n: 'Sample Mangal Karyalaya C', area: 'Hadapsar', min: 150, max: 600, price: [60000, 120000], ac: 'NON_AC', parking: 80, catering: 'IN_HOUSE_ONLY', rooms: null, events: ['wedding', 'thread-ceremony', 'puja', 'community'], fac: ['Kitchen', 'Dining hall', 'Stage'] },
  { n: 'Sample Party Hall D', area: 'Baner', min: 30, max: 120, price: [25000, 60000], ac: 'AC', parking: 20, catering: 'OUTSIDE_ALLOWED', rooms: null, events: ['birthday', 'baby-shower', 'anniversary', 'engagement'], fac: ['Sound system', 'Projector', 'Lift'] },
  { n: 'Sample Convention Centre E', area: 'Kharadi', min: 300, max: 1200, price: [250000, 600000], ac: 'AC', parking: 300, catering: 'BOTH', rooms: 30, events: ['wedding', 'corporate', 'reception', 'community'], fac: ['Stage & LED wall', 'Generator', 'Guest rooms', 'Valet parking'] },
  { n: 'Sample Garden Venue F', area: 'Pimpri', min: 100, max: 500, price: [80000, 200000], ac: 'NON_AC', parking: 100, catering: 'OUTSIDE_ALLOWED', rooms: null, events: ['wedding', 'haldi-mehendi', 'birthday', 'community'], fac: ['Open lawn', 'Stage', 'Generator'] },
];

type SampleVendor = { n: string; cat: string; area: string; kind?: ListingKind; price: [number, number | null, PriceUnit]; events: string[]; services: string[] };
const SAMPLE_VENDORS: SampleVendor[] = [
  { n: 'Sample Caterers', cat: 'catering', area: 'Kothrud', price: [450, 1200, 'PER_PLATE'], events: ['wedding', 'reception', 'birthday', 'corporate', 'puja'], services: ['Veg menus', 'Live counters', 'Service staff'] },
  { n: 'Sample Decorators', cat: 'decoration', area: 'Aundh', price: [40000, 300000, 'PER_EVENT'], events: ['wedding', 'engagement', 'birthday', 'reception'], services: ['Stage', 'Mandap', 'Entrance'] },
  { n: 'Sample Photo Studio', cat: 'photography-videography', area: 'Shivajinagar', price: [35000, 150000, 'PER_EVENT'], events: ['wedding', 'engagement', 'reception', 'haldi-mehendi'], services: ['Candid photos', 'Video', 'Albums'] },
  { n: 'Sample Makeup Studio', cat: 'makeup-artists', area: 'Viman Nagar', price: [8000, 40000, 'PER_EVENT'], events: ['wedding', 'engagement', 'reception'], services: ['Bridal makeup', 'Hair styling', 'Draping'] },
  { n: 'Sample DJ & Sound', cat: 'dj-sound', area: 'Hadapsar', price: [15000, 60000, 'PER_EVENT'], events: ['wedding', 'reception', 'birthday', 'corporate', 'haldi-mehendi'], services: ['DJ', 'Sound', 'Dance floor lighting'] },
  { n: 'Sample Florists', cat: 'florists', area: 'Camp', price: [5000, 80000, 'PER_EVENT'], events: ['wedding', 'puja', 'engagement', 'baby-shower'], services: ['Garlands', 'Varmala', 'Floral decor'] },
  { n: 'Sample Lighting Co.', cat: 'lighting', area: 'Pimpri', price: [10000, 90000, 'PER_EVENT'], events: ['wedding', 'reception', 'corporate', 'community'], services: ['Fairy lights', 'Stage lighting'] },
  { n: 'Sample Tent House', cat: 'tent-furniture', area: 'Katraj', price: [20000, 150000, 'PER_EVENT'], events: ['wedding', 'puja', 'community', 'thread-ceremony'], services: ['Shamiana', 'Chairs & tables'] },
  { n: 'Sample Travels', cat: 'travel-transport', area: 'Swargate', price: [14, 60, 'PER_KM'], events: ['wedding', 'corporate', 'community'], services: ['Tempo traveller', 'Buses', 'Cars'] },
  { n: 'Sample Guest House', cat: 'hotels-accommodation', area: 'Shivajinagar', price: [1800, 6000, 'PER_ROOM_NIGHT'], events: ['wedding', 'corporate'], services: ['AC rooms', 'Block booking'] },
  { n: 'Sample Cake Studio', cat: 'cakes-desserts', area: 'Baner', price: [900, 12000, 'PER_EVENT'], events: ['birthday', 'anniversary', 'baby-shower', 'wedding'], services: ['Custom cakes', 'Dessert tables'] },
  { n: 'Sample Card Printers', cat: 'invitation-printing', area: 'Sadashiv Peth', price: [15, 250, 'PER_PERSON'], events: ['wedding', 'thread-ceremony', 'engagement', 'birthday'], services: ['Wedding cards', 'Digital invites'] },
  { n: 'Sample Anchors', cat: 'anchors-entertainment', area: 'Kothrud', price: [10000, 50000, 'PER_EVENT'], events: ['wedding', 'reception', 'corporate', 'birthday'], services: ['Emcee', 'Games'] },
  { n: 'Sample Event Planners', cat: 'event-planners', area: 'Wakad', price: [60000, null, 'ON_REQUEST'], events: ['wedding', 'corporate', 'reception'], services: ['End-to-end planning', 'Vendor coordination'] },
  { n: 'Sample Mehendi Artist', cat: 'mehendi-artists', area: 'Kondhwa', price: [3000, 15000, 'PER_EVENT'], events: ['wedding', 'haldi-mehendi', 'engagement'], services: ['Bridal mehendi', 'Guest mehendi'] },
  { n: 'Sample Pandit Services', cat: 'pandit-ritual-services', area: 'Sadashiv Peth', price: [2100, 11000, 'PER_EVENT'], events: ['puja', 'wedding', 'thread-ceremony', 'baby-shower'], services: ['Puja', 'Muhurat guidance'] },
];

const SAMPLE_NOTE = 'SAMPLE LISTING — placeholder for design/testing. Not a real business. Contact details intentionally blank.';

async function main() {
  // cities & areas
  for (const [i, c] of CITIES.entries()) {
    await db.city.upsert({ where: { slug: c.slug }, update: { name: c.name, isActive: c.isActive, sortOrder: i }, create: { name: c.name, slug: c.slug, latitude: c.lat, longitude: c.lng, isActive: c.isActive, sortOrder: i } });
  }
  const pune = await db.city.findUniqueOrThrow({ where: { slug: 'pune' } });
  for (const [i, name] of PUNE_AREAS.entries()) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await db.area.upsert({ where: { cityId_slug: { cityId: pune.id, slug } }, update: { name, sortOrder: i }, create: { cityId: pune.id, name, slug, sortOrder: i } });
  }
  // taxonomy
  for (const [i, e] of EVENT_TYPES.entries()) {
    await db.eventType.upsert({ where: { slug: e.slug }, update: { name: e.name, icon: e.icon, description: e.description, sortOrder: i }, create: { ...e, sortOrder: i } });
  }
  for (const [i, [slug, name, icon, description, isVenue]] of CATEGORIES.entries()) {
    await db.category.upsert({ where: { slug }, update: { name, icon, description, isVenue: !!isVenue, sortOrder: i }, create: { slug, name, icon, description, isVenue: !!isVenue, sortOrder: i } });
  }
  const events = new Map((await db.eventType.findMany()).map((e) => [e.slug, e.id]));
  const cats = new Map((await db.category.findMany()).map((c) => [c.slug, c.id]));
  for (const [evSlug, items] of Object.entries(CHECKLISTS)) {
    for (const [catSlug, priority, essential] of items) {
      const eventTypeId = events.get(evSlug)!, categoryId = cats.get(catSlug)!;
      await db.eventTypeCategory.upsert({ where: { eventTypeId_categoryId: { eventTypeId, categoryId } }, update: { priority, essential }, create: { eventTypeId, categoryId, priority, essential } });
    }
  }

  // admin
  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'change-this-password-now';
  if (process.env.NODE_ENV === 'production' && (password === 'change-this-password-now' || password.length < 10))
    throw new Error('Refusing to seed an admin with the default/short password in production. Set ADMIN_PASSWORD (10+ chars).');
  await db.adminUser.upsert({ where: { email }, update: { passwordHash: await bcrypt.hash(password, 12) }, create: { email, name: 'Admin', passwordHash: await bcrypt.hash(password, 12) } });

  // sample listings (clearly labelled; no contact details, no reviews, never "verified")
  if (process.env.SEED_SAMPLE_DATA !== 'false') {
    const areas = new Map((await db.area.findMany({ where: { cityId: pune.id } })).map((a) => [a.name, a.id]));
    const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const evIds = (slugs: string[]) => slugs.map((s) => ({ id: events.get(s)! })).filter((x) => x.id);

    for (const v of SAMPLE_VENUES) {
      const slug = `${slugOf(v.n)}-${slugOf(v.area)}`;
      const data = {
        kind: 'VENUE' as const, name: `${v.n} (Sample)`, slug, tagline: `Sample ${v.ac === 'AC' ? 'air-conditioned' : 'function'} venue in ${v.area}`,
        description: 'This is a sample listing used to preview the layout. It is not a real venue. Real, manually-checked venues will replace these once onboarding starts.',
        categoryId: cats.get('function-halls')!, cityId: pune.id, areaId: areas.get(v.area) ?? null, priceMin: v.price[0], priceMax: v.price[1], priceUnit: 'PER_EVENT' as const,
        status: 'APPROVED' as const, isSample: true, internalNotes: SAMPLE_NOTE, publishedAt: new Date(), services: [],
      };
      const l = await db.listing.upsert({ where: { slug }, update: {}, create: { ...data, eventTypes: { connect: evIds(v.events) } } });
      await db.venueDetails.upsert({
        where: { listingId: l.id }, update: {},
        create: { listingId: l.id, capacityMin: v.min, capacityMax: v.max, acType: v.ac, hasParking: !!v.parking, parkingCapacity: v.parking, cateringPolicy: v.catering, hasRooms: !!v.rooms, roomCount: v.rooms, facilities: v.fac, hasStage: v.fac.some((f) => /stage/i.test(f)), hasGenerator: v.fac.some((f) => /generator|power/i.test(f)), hasOpenLawn: v.fac.some((f) => /lawn/i.test(f)) },
      });
    }
    for (const v of SAMPLE_VENDORS) {
      const slug = `${slugOf(v.n)}-${slugOf(v.area)}`;
      await db.listing.upsert({
        where: { slug }, update: {},
        create: {
          kind: 'VENDOR', name: `${v.n} (Sample)`, slug, tagline: `Sample ${v.cat.replace(/-/g, ' ')} listing in ${v.area}`,
          description: 'This is a sample listing used to preview the layout. It is not a real business.', categoryId: cats.get(v.cat)!, cityId: pune.id, areaId: areas.get(v.area) ?? null,
          priceMin: v.price[0], priceMax: v.price[1], priceUnit: v.price[2], services: v.services, status: 'APPROVED', isSample: true, internalNotes: SAMPLE_NOTE, publishedAt: new Date(),
          eventTypes: { connect: evIds(v.events) },
        },
      });
    }
  }
  console.log('✔ Seed complete. Admin:', email);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
