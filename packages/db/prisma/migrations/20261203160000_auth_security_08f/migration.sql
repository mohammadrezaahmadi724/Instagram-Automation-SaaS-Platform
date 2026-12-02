-- 08f TOTP + Google OAuth

ALTER TABLE "users" ADD COLUMN "totp_secret_enc" TEXT,
ADD COLUMN "totp_secret_key_id" TEXT,
ADD COLUMN "totp_enabled_at" TIMESTAMPTZ(3);

ALTER TABLE "sessions" ADD COLUMN "totp_verified_at" TIMESTAMPTZ(3);

CREATE TABLE "user_totp_backup_codes" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "code_hash" TEXT NOT NULL,
    "used_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_totp_backup_codes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "user_oauth_accounts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_user_id" TEXT NOT NULL,
    "email" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "user_oauth_accounts_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "user_totp_backup_codes_user_id_used_at_idx" ON "user_totp_backup_codes"("user_id", "used_at");

CREATE UNIQUE INDEX "user_oauth_accounts_provider_provider_user_id_key" ON "user_oauth_accounts"("provider", "provider_user_id");

CREATE UNIQUE INDEX "user_oauth_accounts_user_id_provider_key" ON "user_oauth_accounts"("user_id", "provider");

ALTER TABLE "user_totp_backup_codes" ADD CONSTRAINT "user_totp_backup_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "user_oauth_accounts" ADD CONSTRAINT "user_oauth_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;