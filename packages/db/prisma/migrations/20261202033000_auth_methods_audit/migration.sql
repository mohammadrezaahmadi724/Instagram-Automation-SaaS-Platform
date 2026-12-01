-- Auth methods, email login, audit log (additive).
-- Rollback phone_e164 nullable: only if no rows have NULL phone without email; see docs/10.

CREATE TYPE "auth_token_purpose" AS ENUM ('EMAIL_VERIFY', 'PASSWORD_RESET', 'EMAIL_OTP', 'MAGIC_LINK');

ALTER TABLE "users" ADD COLUMN "email" TEXT,
ADD COLUMN "pending_email" TEXT,
ADD COLUMN "email_verified_at" TIMESTAMPTZ(3),
ADD COLUMN "password_hash" TEXT,
ADD COLUMN "password_updated_at" TIMESTAMPTZ(3),
ADD COLUMN "failed_login_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "locked_until" TIMESTAMPTZ(3),
ADD COLUMN "last_login_at" TIMESTAMPTZ(3),
ADD COLUMN "last_activity_at" TIMESTAMPTZ(3),
ADD COLUMN "onboarding_dismissed_at" TIMESTAMPTZ(3);

ALTER TABLE "users" ALTER COLUMN "phone_e164" DROP NOT NULL;

ALTER TABLE "users" ADD CONSTRAINT "users_phone_or_email_chk" CHECK ("phone_e164" IS NOT NULL OR "email" IS NOT NULL);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

ALTER TABLE "sessions" ADD COLUMN "auth_method" TEXT,
ADD COLUMN "device_hash" TEXT,
ADD COLUMN "last_seen_at" TIMESTAMPTZ(3);

CREATE TABLE "auth_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "email" TEXT NOT NULL,
    "purpose" "auth_token_purpose" NOT NULL,
    "token_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "consumed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "auth_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "auth_tokens_token_hash_key" ON "auth_tokens"("token_hash");
CREATE INDEX "auth_tokens_email_purpose_created_at_idx" ON "auth_tokens"("email", "purpose", "created_at");

ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_user_id" UUID,
    "action" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT,
    "meta_json" JSONB NOT NULL,
    "ip_hash" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");
CREATE INDEX "audit_logs_actor_user_id_created_at_idx" ON "audit_logs"("actor_user_id", "created_at");

ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;