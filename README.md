# Function Hub Pune — Local Event Discovery & Service Marketplace (V1 MVP)

> **Everything you need to plan a function, in one place.**
> Pick **City → Area → Function type**, then see function halls and every event service available there. View → Contact (call / WhatsApp) → Request enquiry. Launches in **Pune**, built to expand city by city.

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · PostgreSQL (works with Supabase) · Prisma · Google Maps / Forms / Sheets

---

## What's in Version 1

| Brief requirement | Where it lives |
|---|---|
| City → Area → Function selector | Home hero (`HeroSelector`) → `/explore` shows halls + every relevant service for that selection |
| Function hall / venue directory | `/venues`, `/venues/[slug]` — photos gallery, address, **Google Map + directions**, owner contact, **WhatsApp / call**, capacity, price range, AC/non-AC, parking, catering policy, rooms, facilities, verification, reviews (when real ones exist) |
| All service categories | 20 seeded: halls, catering, decoration, photography & videography, makeup, bridal/groom services, DJ & sound, florists, lighting, tent & furniture, travel, hotels & accommodation, cakes & desserts, invitations & printing, anchors & entertainment, event planners, mehendi, pandit/ritual services, band/dhol/baraat, return gifts — editable in admin |
| Filters: city, area, event type, budget, category | `/venues` and `/services` filter sidebar (+ guests, AC, parking, rooms, catering, verified-only, sort) |
| Individual profile pages | `/venues/[slug]`, `/vendors/[slug]` |
| **Plan My Function** | `/plan` — event type + city + guests + budget → checklist from admin-managed mappings, listing counts, indicative budget split, share/copy/print, send plan to team |
| Vendor registration via Google Forms + Sheets | `/list-your-business` (embedded form + on-site form), admin **Import from Google Sheet**, optional Apps Script webhook → see `docs/GOOGLE_SETUP.md` |
| Manual verification & approval | Applications → *Create draft listing* → verification queue with 5 checks and statuses (`Unverified · In progress · Partially verified · Verified · Rejected`). **"Verified" can't be set unless contact, owner, location and photos are all ticked.** |
| Enquiry management + WhatsApp/phone | Enquiry form on every profile → DB → admin inbox with status, notes, call/WhatsApp buttons, CSV export |
| Admin dashboard | `/admin` — vendors/applications, halls, categories, locations, event types & checklists, listings, verification, enquiries, activity log, CSV reports |
| SEO pages | `/cities/[city]`, `/cities/[city]/area/[area]`, `/cities/[city]/category/[category]`, `/services/[category]`, `/events/[type]`, `sitemap.xml`, `robots.txt`, canonical URLs, JSON-LD (`EventVenue`/`LocalBusiness`/`ItemList`), per-page metadata |
| Pages from the brief | Home, About, Venues, Services, Cities & Locations, Plan Your Function, List Your Business, Contact, Privacy, Terms |
| Secure backend | zod validation on every input, Prisma (no raw SQL), signed-cookie admin sessions, bcrypt, rate limiting, same-origin checks, honeypots, upload signature checks, security headers, internal notes never sent to the public |

**Honest-data rules built in:** no real vendors, venues, reviews or verification claims are seeded. Optional sample listings are labelled *Sample listing*, have no contact details, are `noindex`, and can never show "Verified". Set `SEED_SAMPLE_DATA=false` to skip them.

**Deliberately not in V1 (modular for later):** customer accounts, vendor dashboards, online booking, payments, commissions, review submission. See `docs/ROADMAP.md`.

---

## Quick start (local)

**Prerequisites:** Node.js ≥ 20.9, and PostgreSQL (local, Docker, or a Supabase project).

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env          # then edit .env (see below)

# 3. Database — pick one:
docker compose up -d          # local Postgres on :5432 (matches .env.example), or use Supabase / your own

npm run db:push               # create tables from prisma/schema.prisma
npm run db:seed               # cities, Pune areas, event types, categories, checklists, admin user (+ sample listings)

# 4. Run
npm run dev                   # http://localhost:3000
```

Admin: **http://localhost:3000/admin** — sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env` (created by the seed; change them first).

### Environment variables (`.env.example` has the full annotated list)

| Variable | Purpose |
|---|---|
| `DATABASE_URL`, `DIRECT_URL` | Postgres. On Supabase: pooled string (port 6543, `?pgbouncer=true`) for `DATABASE_URL`, direct (5432) for `DIRECT_URL` |
| `SESSION_SECRET` | 32+ random chars (`openssl rand -base64 48`) — signs admin sessions |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First admin, created by `npm run db:seed` (seed refuses weak/default passwords when `NODE_ENV=production`) |
| `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SITE_NAME` | Canonical URLs, sitemap, branding |
| `NEXT_PUBLIC_PLATFORM_PHONE / _WHATSAPP / _CONTACT_EMAIL` | Your team's contact details (shown in footer/contact page; WhatsApp format `91XXXXXXXXXX`) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Optional. Enables the official Maps Embed; without it a keyless embed + directions links are used |
| `NEXT_PUBLIC_GOOGLE_FORM_URL`, `…_EMBED_URL` | Your vendor Google Form |
| `GOOGLE_SHEET_CSV_URL` | Published CSV of the form's response sheet (admin import) |
| `GOOGLE_SHEETS_WEBHOOK_URL`, `…_SECRET` | Optional Apps Script endpoint for on-site applications |
| `STORAGE_DRIVER` (`local` \| `supabase`), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` | Admin photo uploads. `local` writes to `public/uploads` (dev only) |
| `SEED_SAMPLE_DATA` | `true`/`false` — create labelled sample listings |
| `NEXT_PUBLIC_FEATURE_*` | Flags for future modules (all `false`) |

### Supabase
1. Create a project → **Project Settings → Database → Connection string**. Use the *Transaction pooler* URL as `DATABASE_URL` (append `?pgbouncer=true`) and the *Direct* URL as `DIRECT_URL`.
2. `npm run db:push && npm run db:seed`.
3. For photo uploads: **Storage → New bucket** `listing-images` (**public**), set `STORAGE_DRIVER=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (server-only — never expose it).
4. Row Level Security: the app talks to Postgres only from the server through Prisma, so leave the Data API / anon access disabled for these tables.

### Google Forms / Sheets / Maps
Step-by-step in **`docs/GOOGLE_SETUP.md`** (form questions, publishing the sheet, importer, Apps Script, Maps key).

---

## Day-to-day workflow

1. Vendor registers (Google Form or on-site) → **Admin ▸ Applications** (import the sheet first if using Google Form).
2. Call the vendor → **Create draft listing** (hidden, *In progress*).
3. Open the listing: add photos, prices, map link, event types. Tick checks as you complete them:
   *Contact · Owner/business · Location · Photos & details* (+ *Documents* where applicable).
4. Set **Approved** to publish. Status **Auto** sets *Verified* only when all four required checks are ticked; otherwise it shows "N of 5 checks done" publicly.
5. Enquiries arrive in **Admin ▸ Enquiries**: call/WhatsApp, update status, add notes.
6. Add cities/areas/categories/event types under their admin sections. A city shows publicly once marked **Live**.

---

## Project structure

```
prisma/schema.prisma        Data model (13 models)      prisma/seed.ts        Reference data + admin + samples
database/schema.sql         Reference SQL of the schema  docs/                 Google setup, roadmap, Apps Script
src/
  app/
    (home)/ (site)/         Public site (home has its own dark header)
    admin/                  Admin UI + server actions (actions.ts) + CSV export
    api/                    enquiries · plan · vendor-applications · areas · listings · health · upload
    sitemap.ts robots.ts    SEO
  components/               UI (Header, ListingCard, FilterBar, HeroSelector, PlanWizard, forms, admin/)
  lib/
    db.ts auth.ts session.ts     Prisma client (pg adapter) · admin auth (bcrypt + signed JWT cookie)
    validation.ts                zod schemas for every input
    verification.ts              Verification rules (single source of truth)
    queries.ts                   Search/filter/sort + SEO data access
    sheets.ts storage.ts         Google Sheet import/webhook · image uploads (local / Supabase)
    http.ts ratelimit.ts         API guard: origin check, rate limit, validation
  middleware.ts             Guards /admin/*
scripts/                    smoke-test.ts (E2E), sheet-import-test.ts
tests/                      Unit tests
```

**Design notes.** Public reads go through `src/lib/queries.ts`; admin writes are Next.js Server Actions in `src/app/admin/actions.ts` (each calls `requireAdmin()` and validates with zod); public writes are REST route handlers under `src/app/api`. Halls and vendors share one `Listing` table (`kind` = `VENUE | VENDOR`) with hall-specific fields in `VenueDetails`, so search, enquiries and verification are uniform.

## Testing

```bash
npm run typecheck      # TypeScript
npm test               # unit tests: phone/price helpers, verification rules, CSV mapping, validation, budget split
npm run build && npm start &     # then, with a seeded DB:
npm run test:e2e       # ~100 HTTP checks: every public page, filters, enquiry/plan/vendor APIs, admin login,
                       # listing create → validate → approve → verify → public page, queue, enquiries, applications, master data
npm run test:sheets    # Google Sheet import (dedupe), webhook, upload validation — no Google account needed
```
`test:e2e` creates temporary records and deletes them afterwards (use a dev database).

## Deployment

- **Node host / VPS / Docker / Railway / Render:** `npm run build && npm start`. Set all env vars, run `npm run db:push` and `npm run db:seed` once (with a strong `ADMIN_PASSWORD`, `NODE_ENV=production`).
- **Vercel:** works; set `STORAGE_DRIVER=supabase` (the filesystem is not persistent) and note the in-memory rate limiter is per-instance — swap `src/lib/ratelimit.ts` for Upstash/Redis for strict limits.
- Set `NEXT_PUBLIC_SITE_URL` to your real domain; submit `/sitemap.xml` to Google Search Console.
- Review `/privacy` and `/terms` with a lawyer before launch — they are sensible templates, not legal advice.

## Known limitations / next steps
- Fonts load from Google Fonts (Young Serif, Figtree) with system fallbacks.
- No stock photos are bundled (none are fabricated either): listings without photos show a category-coloured placeholder.
- Reviews: model + public rendering exist; submission and moderation UI come with the booking module.
- Admin is a single role; there is no email/SMS notification yet (enquiries appear in the admin inbox) — see `docs/ROADMAP.md`.
