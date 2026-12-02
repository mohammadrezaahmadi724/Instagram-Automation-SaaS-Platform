CREATE TABLE "workspace_wallets" (
    "workspace_id" UUID NOT NULL,
    "balance_rial" BIGINT NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "workspace_wallets_pkey" PRIMARY KEY ("workspace_id")
);

CREATE TABLE "wallet_ledger_entries" (
    "id" UUID NOT NULL,
    "workspace_id" UUID NOT NULL,
    "amount_rial" BIGINT NOT NULL,
    "direction" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "reference_type" TEXT,
    "reference_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_ledger_entries_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "billing_promo_codes" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "percent_off" INTEGER NOT NULL,
    "max_redemptions" INTEGER,
    "redemption_count" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMPTZ(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "billing_promo_codes_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "payment_receipts"
ADD COLUMN "promo_code" TEXT,
ADD COLUMN "prorate_credit_rial" BIGINT NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX "billing_promo_codes_code_key" ON "billing_promo_codes"("code");
CREATE INDEX "wallet_ledger_entries_workspace_id_idx" ON "wallet_ledger_entries"("workspace_id");

ALTER TABLE "workspace_wallets"
ADD CONSTRAINT "workspace_wallets_workspace_id_fkey"
FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "wallet_ledger_entries"
ADD CONSTRAINT "wallet_ledger_entries_workspace_id_fkey"
FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;