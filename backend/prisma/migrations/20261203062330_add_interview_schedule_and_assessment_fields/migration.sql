/*
  Warnings:

  - Added the required column `updatedAt` to the `InterviewSchedule` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "InterviewStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED');

-- AlterTable
ALTER TABLE "InterviewAssessment" ADD COLUMN     "commitmentScore" INTEGER,
ADD COLUMN     "communicationScore" INTEGER,
ADD COLUMN     "fitScore" INTEGER,
ADD COLUMN     "motivationScore" INTEGER,
ADD COLUMN     "teamworkScore" INTEGER;

-- AlterTable
ALTER TABLE "InterviewSchedule" ADD COLUMN     "endTime" TEXT,
ADD COLUMN     "interviewerName" TEXT,
ADD COLUMN     "method" TEXT NOT NULL DEFAULT 'Tatap Muka',
ADD COLUMN     "status" "InterviewStatus" NOT NULL DEFAULT 'SCHEDULED',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;
