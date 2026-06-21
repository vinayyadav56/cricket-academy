-- CreateEnum
CREATE TYPE "LeadSource" AS ENUM ('WEBSITE_CONTACT', 'JOIN_ACADEMY', 'FREE_TRIAL', 'EVENT', 'REFERRAL', 'WALK_IN', 'OTHER');

-- CreateEnum
CREATE TYPE "OtpPurpose" AS ENUM ('CHILD_LINK', 'PARENT_REGISTER');

-- CreateEnum
CREATE TYPE "ContentType" AS ENUM ('NEWS', 'BLOG');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "InquiryStatus" ADD VALUE 'INTERESTED';
ALTER TYPE "InquiryStatus" ADD VALUE 'JOINED';
ALTER TYPE "InquiryStatus" ADD VALUE 'REJECTED';

-- DropIndex
DROP INDEX "NewsPost_academyId_status_publishedAt_idx";

-- AlterTable
ALTER TABLE "Academy" ADD COLUMN     "mapEmbedUrl" TEXT,
ADD COLUMN     "ogImageUrl" TEXT,
ADD COLUMN     "whatsappPhone" TEXT,
ADD COLUMN     "youtubeUrl" TEXT;

-- AlterTable
ALTER TABLE "CmsPage" ADD COLUMN     "canonicalUrl" TEXT,
ADD COLUMN     "keywords" TEXT,
ADD COLUMN     "ogImageUrl" TEXT;

-- AlterTable
ALTER TABLE "Evaluation" ADD COLUMN     "visibleToParent" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Inquiry" ADD COLUMN     "assignedToId" TEXT,
ADD COLUMN     "interestedProgram" TEXT,
ADD COLUMN     "source" "LeadSource" NOT NULL DEFAULT 'WEBSITE_CONTACT';

-- AlterTable
ALTER TABLE "NewsPost" ADD COLUMN     "canonicalUrl" TEXT,
ADD COLUMN     "keywords" TEXT,
ADD COLUMN     "ogImageUrl" TEXT,
ADD COLUMN     "seoDescription" TEXT,
ADD COLUMN     "seoTitle" TEXT,
ADD COLUMN     "type" "ContentType" NOT NULL DEFAULT 'NEWS';

-- AlterTable
ALTER TABLE "Player" ADD COLUMN     "isFeatured" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "updatedAt" DROP DEFAULT;

-- CreateTable
CREATE TABLE "LeadNote" (
    "id" TEXT NOT NULL,
    "inquiryId" TEXT NOT NULL,
    "authorId" TEXT,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeadNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OtpToken" (
    "id" TEXT NOT NULL,
    "academyId" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "purpose" "OtpPurpose" NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OtpToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Testimonial" (
    "id" TEXT NOT NULL,
    "academyId" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "role" TEXT,
    "quote" TEXT NOT NULL,
    "photoUrl" TEXT,
    "rating" INTEGER DEFAULT 5,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Testimonial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sponsor" (
    "id" TEXT NOT NULL,
    "academyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logoUrl" TEXT,
    "websiteUrl" TEXT,
    "tier" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sponsor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeaturedVideo" (
    "id" TEXT NOT NULL,
    "academyId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "youtubeUrl" TEXT NOT NULL,
    "category" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeaturedVideo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Facility" (
    "id" TEXT NOT NULL,
    "academyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "icon" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Facility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Achievement" (
    "id" TEXT NOT NULL,
    "academyId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "year" INTEGER,
    "level" TEXT,
    "playerId" TEXT,
    "imageUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Achievement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LeadNote_inquiryId_idx" ON "LeadNote"("inquiryId");

-- CreateIndex
CREATE INDEX "OtpToken_phone_purpose_idx" ON "OtpToken"("phone", "purpose");

-- CreateIndex
CREATE INDEX "Testimonial_academyId_active_idx" ON "Testimonial"("academyId", "active");

-- CreateIndex
CREATE INDEX "Sponsor_academyId_active_idx" ON "Sponsor"("academyId", "active");

-- CreateIndex
CREATE INDEX "FeaturedVideo_academyId_active_idx" ON "FeaturedVideo"("academyId", "active");

-- CreateIndex
CREATE INDEX "Facility_academyId_active_idx" ON "Facility"("academyId", "active");

-- CreateIndex
CREATE INDEX "Achievement_academyId_idx" ON "Achievement"("academyId");

-- CreateIndex
CREATE INDEX "Inquiry_academyId_source_idx" ON "Inquiry"("academyId", "source");

-- CreateIndex
CREATE INDEX "NewsPost_academyId_type_status_publishedAt_idx" ON "NewsPost"("academyId", "type", "status", "publishedAt");

-- AddForeignKey
ALTER TABLE "LeadNote" ADD CONSTRAINT "LeadNote_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "Inquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
