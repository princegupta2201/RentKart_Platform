-- CreateEnum
CREATE TYPE "PhoneCheckState" AS ENUM ('NOT_REQUESTED', 'PENDING', 'CONFIRMED', 'DECLINED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "phoneCheckAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "phoneCheckId" TEXT,
ADD COLUMN     "phoneCheckRequestedAt" TIMESTAMP(3),
ADD COLUMN     "phoneCheckState" "PhoneCheckState" NOT NULL DEFAULT 'NOT_REQUESTED',
ADD COLUMN     "phoneReviewedAt" TIMESTAMP(3),
ADD COLUMN     "phoneReviewedBy" TEXT;

-- CreateIndex
CREATE INDEX "User_phoneCheckState_phoneCheckRequestedAt_idx" ON "User"("phoneCheckState", "phoneCheckRequestedAt");

