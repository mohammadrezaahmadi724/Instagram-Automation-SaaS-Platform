CREATE TYPE "contact_source" AS ENUM ('MANUAL', 'DM', 'FORM');

CREATE TABLE "workspace_contacts" (
    "id" UUID NOT NULL,
    "workspace_id" UUID NOT NULL,
    "display_name" TEXT,
    "instagram_username" TEXT,
    "phone_e164" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "notes" TEXT,
    "source" "contact_source" NOT NULL DEFAULT 'MANUAL',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "workspace_contacts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "workspace_ice_breakers" (
    "id" UUID NOT NULL,
    "workspace_id" UUID NOT NULL,
    "question" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "workspace_ice_breakers_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "automation_rules" ADD COLUMN "rule_config_json" JSONB;

CREATE INDEX "workspace_contacts_workspace_id_idx" ON "workspace_contacts"("workspace_id");
CREATE INDEX "workspace_ice_breakers_workspace_id_idx" ON "workspace_ice_breakers"("workspace_id");

ALTER TABLE "workspace_contacts" ADD CONSTRAINT "workspace_contacts_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "workspace_ice_breakers" ADD CONSTRAINT "workspace_ice_breakers_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE;