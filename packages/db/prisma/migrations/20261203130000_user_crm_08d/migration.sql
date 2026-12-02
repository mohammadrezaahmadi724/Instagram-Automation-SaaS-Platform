-- CreateEnum
CREATE TYPE "user_acquisition_channel" AS ENUM ('INSTAGRAM', 'TELEGRAM', 'OFFICE_PHONE', 'WEBSITE', 'OTHER');

-- CreateEnum
CREATE TYPE "support_contact_channel" AS ENUM ('PHONE', 'TELEGRAM', 'INSTAGRAM', 'EMAIL', 'IN_APP', 'OTHER');

-- AlterTable
ALTER TABLE "users" ADD COLUMN "acquisition_channel" "user_acquisition_channel";

-- CreateTable
CREATE TABLE "support_contact_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "channel" "support_contact_channel" NOT NULL,
    "summary" TEXT NOT NULL,
    "actor_user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_contact_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "support_contact_logs_user_id_created_at_idx" ON "support_contact_logs"("user_id", "created_at");

ALTER TABLE "support_contact_logs" ADD CONSTRAINT "support_contact_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "support_contact_logs" ADD CONSTRAINT "support_contact_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;