-- CreateEnum
CREATE TYPE "consent_channel" AS ENUM ('EMAIL', 'SMS');
CREATE TYPE "consent_purpose" AS ENUM ('ONBOARDING', 'MARKETING');
CREATE TYPE "consent_status" AS ENUM ('GRANTED', 'REVOKED');
CREATE TYPE "consent_source" AS ENUM ('SIGNUP', 'PREFERENCE_CENTER', 'UNSUBSCRIBE_LINK', 'SMS_OPTOUT', 'ADMIN_IMPORT', 'ONBOARDING_STEP');
CREATE TYPE "campaign_channel" AS ENUM ('EMAIL', 'SMS');
CREATE TYPE "campaign_purpose" AS ENUM ('ONBOARDING', 'MARKETING', 'SERVICE');
CREATE TYPE "campaign_status" AS ENUM ('DRAFT', 'SCHEDULED', 'SENDING', 'PAUSED', 'COMPLETED', 'CANCELED', 'FAILED');
CREATE TYPE "campaign_recipient_status" AS ENUM ('PENDING', 'QUEUED', 'SENT', 'DELIVERED', 'FAILED', 'SKIPPED_NO_CONSENT', 'SKIPPED_SUPPRESSED', 'SKIPPED_WINDOW');
CREATE TYPE "message_event_type" AS ENUM ('OPEN', 'CLICK', 'BOUNCE', 'COMPLAINT', 'UNSUBSCRIBE', 'DELIVERED', 'OPTOUT');

-- CreateTable
CREATE TABLE "consent_records" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "email" TEXT,
    "phone_e164" TEXT,
    "channel" "consent_channel" NOT NULL,
    "purpose" "consent_purpose" NOT NULL,
    "status" "consent_status" NOT NULL,
    "source" "consent_source" NOT NULL,
    "text_version" TEXT NOT NULL,
    "ip_hash" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "consent_records_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "segments" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "rules_json" JSONB NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "segments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "campaigns" (
    "id" UUID NOT NULL,
    "channel" "campaign_channel" NOT NULL,
    "purpose" "campaign_purpose" NOT NULL,
    "name" TEXT NOT NULL,
    "status" "campaign_status" NOT NULL DEFAULT 'DRAFT',
    "segment_id" UUID NOT NULL,
    "template_key" TEXT,
    "email_subject" TEXT,
    "email_body_html" TEXT,
    "email_body_text" TEXT,
    "sms_body" TEXT,
    "scheduled_at" TIMESTAMPTZ(3),
    "rate_limit_per_minute" INTEGER NOT NULL DEFAULT 30,
    "daily_cap" INTEGER,
    "track_opens" BOOLEAN NOT NULL DEFAULT false,
    "track_clicks" BOOLEAN NOT NULL DEFAULT false,
    "queued_count" INTEGER NOT NULL DEFAULT 0,
    "sent_count" INTEGER NOT NULL DEFAULT 0,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "skipped_count" INTEGER NOT NULL DEFAULT 0,
    "estimated_cost_rial" INTEGER,
    "test_sent_at" TIMESTAMPTZ(3),
    "test_sent_by_user_id" UUID,
    "created_by_user_id" UUID NOT NULL,
    "started_at" TIMESTAMPTZ(3),
    "finished_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "campaign_recipients" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "destination" TEXT NOT NULL,
    "status" "campaign_recipient_status" NOT NULL DEFAULT 'PENDING',
    "email_message_id" UUID,
    "sms_message_id" UUID,
    "sent_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "campaign_recipients_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "message_events" (
    "id" UUID NOT NULL,
    "channel" "campaign_channel" NOT NULL,
    "message_id" TEXT NOT NULL,
    "type" "message_event_type" NOT NULL,
    "url_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "message_events_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "sms_opt_outs" (
    "id" UUID NOT NULL,
    "phone_e164" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "sms_opt_outs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "consent_records_user_id_channel_purpose_created_at_idx" ON "consent_records"("user_id", "channel", "purpose", "created_at");
CREATE INDEX "consent_records_email_channel_purpose_created_at_idx" ON "consent_records"("email", "channel", "purpose", "created_at");
CREATE INDEX "consent_records_phone_e164_channel_purpose_created_at_idx" ON "consent_records"("phone_e164", "channel", "purpose", "created_at");
CREATE INDEX "campaigns_status_scheduled_at_idx" ON "campaigns"("status", "scheduled_at");
CREATE UNIQUE INDEX "campaign_recipients_campaign_id_user_id_key" ON "campaign_recipients"("campaign_id", "user_id");
CREATE INDEX "campaign_recipients_campaign_id_status_idx" ON "campaign_recipients"("campaign_id", "status");
CREATE INDEX "message_events_message_id_type_idx" ON "message_events"("message_id", "type");
CREATE UNIQUE INDEX "sms_opt_outs_phone_e164_key" ON "sms_opt_outs"("phone_e164");

-- AddForeignKey
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_segment_id_fkey" FOREIGN KEY ("segment_id") REFERENCES "segments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "campaign_recipients" ADD CONSTRAINT "campaign_recipients_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;