# Roadmap & modularity

Version 1 is deliberately small: **View → Contact → Request enquiry**, manual vendor verification, one launch city.
The structure leaves clean seams for everything in the brief's longer-term vision.

| Later module | Where it plugs in | V1 groundwork already present |
|---|---|---|
| Vendor registration/login + dashboard | New `VendorUser` model → `Listing` (one-to-many); new `src/app/(vendor)/` route group; reuse `listingSchema` | `Listing` owns all vendor data; `VendorApplication` already models onboarding; `NEXT_PUBLIC_FEATURE_VENDOR_DASHBOARD` flag |
| Customer accounts | New `User` model; link `Enquiry.userId` (nullable) | Enquiries are already stored with contact + event details; `NEXT_PUBLIC_FEATURE_CUSTOMER_ACCOUNTS` flag |
| Online booking | New `Booking` model referencing `Enquiry` + `Listing`; status flow Enquiry → Quoted → Confirmed | `EnquiryStatus` already has QUALIFIED / CONFIRMED; `NEXT_PUBLIC_FEATURE_BOOKING` flag |
| Payments & commissions | New `Payment`, `CommissionRule` (per category / per vendor), `Payout` | Categories and listings are stable keys for commission rules; `Enquiry.source` for attribution |
| Reviews & ratings | `Review` model + moderation status **already exist**; public page already renders approved reviews and emits `aggregateRating` only when real reviews exist | Add a submission form (after booking) and an admin moderation page |
| Premium / featured listings, subscriptions | `Listing.isFeatured` already boosts ranking; add `Plan`/`Subscription` models | Ranking logic is centralised in `buildOrder()` in `src/lib/queries.ts` |
| More cities | Admin → Locations → add city, mark **Live** | Everything is city-scoped; URLs are `/cities/[city]/…` |
| Multiple admins / roles | Add `role` to `AdminUser`; check in `requireAdmin()` | Single guard function used by every admin action |
| Email / SMS notifications | Add a `notify()` helper called from `/api/enquiries` and `/api/vendor-applications` | Single creation point for both |
| Redis rate limiting | Replace `src/lib/ratelimit.ts` internals (same signature) | — |

Feature flags live in `src/config/site.ts` (`features`). They are `false` in V1 and currently gate nothing — they exist so new modules can be merged dark and switched on per environment.
