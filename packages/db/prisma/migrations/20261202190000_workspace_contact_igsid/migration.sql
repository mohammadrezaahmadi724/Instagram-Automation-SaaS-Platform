ALTER TABLE "workspace_contacts" ADD COLUMN "instagram_igsid" TEXT;

CREATE UNIQUE INDEX "workspace_contacts_workspace_igsid_uidx" ON "workspace_contacts"("workspace_id", "instagram_igsid");