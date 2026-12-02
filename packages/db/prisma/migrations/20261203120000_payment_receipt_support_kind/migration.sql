-- CreateEnum
CREATE TYPE "payment_receipt_kind" AS ENUM ('SUBSCRIPTION', 'SUPPORT');

-- AlterTable
ALTER TABLE "payment_receipts" ADD COLUMN "kind" "payment_receipt_kind" NOT NULL DEFAULT 'SUBSCRIPTION';
ALTER TABLE "payment_receipts" ADD COLUMN "paid_at" TIMESTAMPTZ(3);
ALTER TABLE "payment_receipts" ADD COLUMN "supporter_display_name" TEXT;
ALTER TABLE "payment_receipts" ADD COLUMN "supporter_anonymous" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "payment_receipts" ALTER COLUMN "workspace_id" DROP NOT NULL;
ALTER TABLE "payment_receipts" ALTER COLUMN "plan_id" DROP NOT NULL;

CREATE INDEX "payment_receipts_kind_status_idx" ON "payment_receipts"("kind", "status");