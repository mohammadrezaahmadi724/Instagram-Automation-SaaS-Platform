CREATE TYPE "wallet_ledger_direction" AS ENUM ('IN', 'OUT');

ALTER TABLE "wallet_ledger_entries"
ALTER COLUMN "direction" TYPE "wallet_ledger_direction" USING ("direction"::"wallet_ledger_direction");