-- CreateEnum
CREATE TYPE "sms_message_kind" AS ENUM ('OTP', 'SERVICE', 'MARKETING', 'TEST');

-- CreateEnum
CREATE TYPE "sms_delivery_status" AS ENUM ('QUEUED', 'SENT', 'DELIVERED', 'FAILED', 'UNDELIVERED');

-- CreateTable
CREATE TABLE "sms_provider_configs" (
    "id" UUID NOT NULL,
    "adapter" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "credentials_enc" TEXT NOT NULL,
    "credentials_key_id" TEXT NOT NULL,
    "service_line" TEXT,
    "ads_line" TEXT,
    "otp_template" TEXT,
    "ads_auto_appends_opt_out" BOOLEAN NOT NULL DEFAULT true,
    "price_per_part_rial" INTEGER,
    "settings_json" JSONB NOT NULL DEFAULT '{}',
    "verified_at" TIMESTAMPTZ(3),
    "last_test_at" TIMESTAMPTZ(3),
    "last_test_ok" BOOLEAN,
    "last_balance" TEXT,
    "last_balance_at" TIMESTAMPTZ(3),
    "use_as_fallback" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sms_provider_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sms_messages" (
    "id" UUID NOT NULL,
    "provider_id" UUID,
    "kind" "sms_message_kind" NOT NULL,
    "event_key" TEXT,
    "to_e164" TEXT NOT NULL,
    "status" "sms_delivery_status" NOT NULL,
    "parts" INTEGER NOT NULL DEFAULT 1,
    "provider_message_id" TEXT,
    "error_code" TEXT,
    "error_message" TEXT,
    "cost_rial" INTEGER,
    "campaign_id" UUID,
    "dedupe_key" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_at" TIMESTAMPTZ(3),
    "delivered_at" TIMESTAMPTZ(3),

    CONSTRAINT "sms_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sms_provider_configs_is_active_priority_idx" ON "sms_provider_configs"("is_active", "priority");

-- CreateIndex
CREATE UNIQUE INDEX "sms_messages_dedupe_key_key" ON "sms_messages"("dedupe_key");

-- CreateIndex
CREATE INDEX "sms_messages_created_at_idx" ON "sms_messages"("created_at");

-- CreateIndex
CREATE INDEX "sms_messages_to_e164_created_at_idx" ON "sms_messages"("to_e164", "created_at");

-- CreateIndex
CREATE INDEX "sms_messages_status_created_at_idx" ON "sms_messages"("status", "created_at");

-- AddForeignKey
ALTER TABLE "sms_messages" ADD CONSTRAINT "sms_messages_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "sms_provider_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;