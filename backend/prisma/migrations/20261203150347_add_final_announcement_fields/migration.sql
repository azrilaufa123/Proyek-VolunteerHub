-- AlterTable
ALTER TABLE "Registration" ADD COLUMN     "announcementPublished" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "announcementPublishedAt" TIMESTAMP(3),
ADD COLUMN     "finalDecidedAt" TIMESTAMP(3),
ADD COLUMN     "finalNotes" TEXT;
