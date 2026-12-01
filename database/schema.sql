-- Reference SQL for the schema in prisma/schema.prisma (PostgreSQL).
-- The source of truth is prisma/schema.prisma — set up your database with `npm run db:push` (or `prisma migrate dev`).
-- This file exists so the data model can be reviewed or applied manually (e.g. in the Supabase SQL editor).

CREATE TYPE "ListingKind" AS ENUM ('VENUE', 'VENDOR');
CREATE TYPE "ListingStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'ARCHIVED');
CREATE TYPE "VerificationStatus" AS ENUM ('UNVERIFIED', 'IN_PROGRESS', 'PARTIALLY_VERIFIED', 'VERIFIED', 'REJECTED');
CREATE TYPE "PriceUnit" AS ENUM ('PER_EVENT', 'PER_DAY', 'PER_PLATE', 'PER_PERSON', 'PER_HOUR', 'PER_KM', 'PER_ROOM_NIGHT', 'ON_REQUEST');
CREATE TYPE "AcType" AS ENUM ('AC', 'NON_AC', 'BOTH');
CREATE TYPE "CateringPolicy" AS ENUM ('IN_HOUSE_ONLY', 'OUTSIDE_ALLOWED', 'BOTH', 'NOT_AVAILABLE');
CREATE TYPE "EnquiryType" AS ENUM ('LISTING', 'PLAN', 'GENERAL');
CREATE TYPE "EnquiryStatus" AS ENUM ('NEW', 'CONTACTED', 'QUALIFIED', 'CONFIRMED', 'CLOSED', 'SPAM');
CREATE TYPE "ApplicationStatus" AS ENUM ('NEW', 'IN_REVIEW', 'NEEDS_INFO', 'APPROVED', 'REJECTED');
CREATE TYPE "ApplicationSource" AS ENUM ('WEBSITE_FORM', 'GOOGLE_SHEET', 'MANUAL');
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TABLE "City" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "state" TEXT NOT NULL DEFAULT 'Maharashtra',
  "latitude" DOUBLE PRECISION,
  "longitude" DOUBLE PRECISION,
  "isActive" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "City_slug_key" ON "City"("slug");
CREATE TABLE "Area" (
  "id" TEXT NOT NULL,
  "cityId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "pincode" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Area_cityId_slug_key" ON "Area"("cityId", "slug");
CREATE TABLE "EventType" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "icon" TEXT NOT NULL DEFAULT 'PartyPopper',
  "description" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "EventType_slug_key" ON "EventType"("slug");
CREATE TABLE "Category" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "icon" TEXT NOT NULL DEFAULT 'Sparkles',
  "description" TEXT,
  "isVenue" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");
CREATE TABLE "EventTypeCategory" (
  "eventTypeId" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "priority" INTEGER NOT NULL DEFAULT 100,
  "essential" BOOLEAN NOT NULL DEFAULT true,
  PRIMARY KEY ("eventTypeId", "categoryId")
);
CREATE TABLE "Listing" (
  "id" TEXT NOT NULL,
  "kind" "ListingKind" NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "tagline" TEXT,
  "description" TEXT,
  "categoryId" TEXT NOT NULL,
  "cityId" TEXT NOT NULL,
  "areaId" TEXT,
  "address" TEXT,
  "pincode" TEXT,
  "latitude" DOUBLE PRECISION,
  "longitude" DOUBLE PRECISION,
  "googleMapsUrl" TEXT,
  "ownerName" TEXT,
  "contactPhone" TEXT,
  "whatsapp" TEXT,
  "email" TEXT,
  "website" TEXT,
  "instagram" TEXT,
  "facebook" TEXT,
  "youtube" TEXT,
  "coverImage" TEXT,
  "images" TEXT[] NOT NULL DEFAULT '{}',
  "priceMin" INTEGER,
  "priceMax" INTEGER,
  "priceUnit" "PriceUnit" NOT NULL DEFAULT 'ON_REQUEST',
  "priceNote" TEXT,
  "services" TEXT[] NOT NULL DEFAULT '{}',
  "yearsInBusiness" INTEGER,
  "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
  "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
  "contactVerified" BOOLEAN NOT NULL DEFAULT false,
  "ownerVerified" BOOLEAN NOT NULL DEFAULT false,
  "locationVerified" BOOLEAN NOT NULL DEFAULT false,
  "photosVerified" BOOLEAN NOT NULL DEFAULT false,
  "documentsVerified" BOOLEAN NOT NULL DEFAULT false,
  "verifiedAt" TIMESTAMP(3),
  "verificationNotes" TEXT,
  "internalNotes" TEXT,
  "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  "isSample" BOOLEAN NOT NULL DEFAULT false,
  "viewCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "publishedAt" TIMESTAMP(3),
  PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Listing_slug_key" ON "Listing"("slug");
CREATE TABLE "VenueDetails" (
  "listingId" TEXT NOT NULL,
  "capacityMin" INTEGER,
  "capacityMax" INTEGER,
  "seatingCapacity" INTEGER,
  "acType" "AcType" NOT NULL DEFAULT 'BOTH',
  "hasParking" BOOLEAN NOT NULL DEFAULT false,
  "parkingCapacity" INTEGER,
  "cateringPolicy" "CateringPolicy" NOT NULL DEFAULT 'OUTSIDE_ALLOWED',
  "hasRooms" BOOLEAN NOT NULL DEFAULT false,
  "roomCount" INTEGER,
  "hasStage" BOOLEAN NOT NULL DEFAULT false,
  "hasGenerator" BOOLEAN NOT NULL DEFAULT false,
  "hasBridalRoom" BOOLEAN NOT NULL DEFAULT false,
  "hasOpenLawn" BOOLEAN NOT NULL DEFAULT false,
  "facilities" TEXT[] NOT NULL DEFAULT '{}',
  "rules" TEXT,
  PRIMARY KEY ("listingId")
);
CREATE TABLE "Review" (
  "id" TEXT NOT NULL,
  "listingId" TEXT NOT NULL,
  "authorName" TEXT NOT NULL,
  "rating" INTEGER NOT NULL,
  "comment" TEXT,
  "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id")
);
CREATE TABLE "Enquiry" (
  "id" TEXT NOT NULL,
  "type" "EnquiryType" NOT NULL DEFAULT 'LISTING',
  "listingId" TEXT,
  "eventTypeId" TEXT,
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "email" TEXT,
  "eventDate" TIMESTAMP(3),
  "guestCount" INTEGER,
  "budget" INTEGER,
  "cityText" TEXT,
  "message" TEXT,
  "status" "EnquiryStatus" NOT NULL DEFAULT 'NEW',
  "adminNotes" TEXT,
  "source" TEXT NOT NULL DEFAULT 'website',
  "ipHash" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE TABLE "PlanRequest" (
  "id" TEXT NOT NULL,
  "eventTypeId" TEXT NOT NULL,
  "cityId" TEXT NOT NULL,
  "guestCount" INTEGER NOT NULL,
  "budget" INTEGER,
  "checklist" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id")
);
CREATE TABLE "VendorApplication" (
  "id" TEXT NOT NULL,
  "source" "ApplicationSource" NOT NULL DEFAULT 'WEBSITE_FORM',
  "sourceKey" TEXT,
  "businessName" TEXT NOT NULL,
  "ownerName" TEXT,
  "phone" TEXT,
  "whatsapp" TEXT,
  "email" TEXT,
  "cityText" TEXT,
  "areaText" TEXT,
  "address" TEXT,
  "mapsUrl" TEXT,
  "categoryText" TEXT,
  "priceRange" TEXT,
  "photoLinks" TEXT[] NOT NULL DEFAULT '{}',
  "socialLinks" TEXT,
  "proofsNotes" TEXT,
  "details" TEXT,
  "rawData" JSONB,
  "status" "ApplicationStatus" NOT NULL DEFAULT 'NEW',
  "reviewNote" TEXT,
  "listingId" TEXT,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "VendorApplication_sourceKey_key" ON "VendorApplication"("sourceKey");
CREATE UNIQUE INDEX "VendorApplication_listingId_key" ON "VendorApplication"("listingId");
CREATE TABLE "AdminUser" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT,
  "passwordHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastLoginAt" TIMESTAMP(3),
  PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");
CREATE TABLE "ActivityLog" (
  "id" TEXT NOT NULL,
  "listingId" TEXT,
  "actor" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "detail" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id")
);
CREATE INDEX "Area_cityId_idx" ON "Area"("cityId");
CREATE INDEX "EventTypeCategory_categoryId_idx" ON "EventTypeCategory"("categoryId");
CREATE INDEX "Listing_status_kind_idx" ON "Listing"("status", "kind");
CREATE INDEX "Listing_cityId_areaId_idx" ON "Listing"("cityId", "areaId");
CREATE INDEX "Listing_categoryId_idx" ON "Listing"("categoryId");
CREATE INDEX "Listing_verificationStatus_idx" ON "Listing"("verificationStatus");
CREATE INDEX "Review_listingId_status_idx" ON "Review"("listingId", "status");
CREATE INDEX "Enquiry_status_createdAt_idx" ON "Enquiry"("status", "createdAt");
CREATE INDEX "Enquiry_listingId_idx" ON "Enquiry"("listingId");
CREATE INDEX "PlanRequest_createdAt_idx" ON "PlanRequest"("createdAt");
CREATE INDEX "VendorApplication_status_submittedAt_idx" ON "VendorApplication"("status", "submittedAt");
CREATE INDEX "ActivityLog_listingId_createdAt_idx" ON "ActivityLog"("listingId", "createdAt");
ALTER TABLE "Area" ADD CONSTRAINT "Area_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventTypeCategory" ADD CONSTRAINT "EventTypeCategory_eventTypeId_fkey" FOREIGN KEY ("eventTypeId") REFERENCES "EventType"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventTypeCategory" ADD CONSTRAINT "EventTypeCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "Area"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "VenueDetails" ADD CONSTRAINT "VenueDetails_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Review" ADD CONSTRAINT "Review_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Enquiry" ADD CONSTRAINT "Enquiry_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Enquiry" ADD CONSTRAINT "Enquiry_eventTypeId_fkey" FOREIGN KEY ("eventTypeId") REFERENCES "EventType"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PlanRequest" ADD CONSTRAINT "PlanRequest_eventTypeId_fkey" FOREIGN KEY ("eventTypeId") REFERENCES "EventType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PlanRequest" ADD CONSTRAINT "PlanRequest_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "VendorApplication" ADD CONSTRAINT "VendorApplication_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ActivityLog" ADD CONSTRAINT "ActivityLog_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE TABLE "_EventTypeToListing" ("A" TEXT NOT NULL, "B" TEXT NOT NULL);
CREATE UNIQUE INDEX "_EventTypeToListing_AB_unique" ON "_EventTypeToListing"("A","B");
CREATE INDEX "_EventTypeToListing_B_index" ON "_EventTypeToListing"("B");
ALTER TABLE "_EventTypeToListing" ADD FOREIGN KEY ("A") REFERENCES "EventType"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_EventTypeToListing" ADD FOREIGN KEY ("B") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;