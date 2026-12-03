-- AlterEnum
ALTER TYPE "sms_delivery_status" ADD VALUE 'SKIPPED';

-- CreateTable
CREATE TABLE "sms_templates" (
    "id" UUID NOT NULL,
    "provider_id" UUID NOT NULL,
    "event_key" TEXT NOT NULL,
    "provider_template_id" TEXT NOT NULL,
    "param_map" JSONB NOT NULL DEFAULT '{}',
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "last_test_at" TIMESTAMPTZ(3),
    "last_test_ok" BOOLEAN,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sms_templates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sms_templates_provider_id_event_key_key" ON "sms_templates"("provider_id", "event_key");
CREATE INDEX "sms_templates_event_key_idx" ON "sms_templates"("event_key");

ALTER TABLE "sms_templates" ADD CONSTRAINT "sms_templates_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "sms_provider_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "sms_templates" (
    "id",
    "provider_id",
    "event_key",
    "provider_template_id",
    "param_map",
    "is_enabled",
    "updated_at"
)
SELECT
    gen_random_uuid(),
    c."id",
    'auth.otp',
    c."otp_template",
    CASE
        WHEN c."adapter" = 'smsir' THEN '{"code":{"param":"Code","type":"string"}}'::jsonb
        ELSE '{"code":{"param":"code","type":"number"}}'::jsonb
    END,
    true,
    CURRENT_TIMESTAMP
FROM "sms_provider_configs" c
WHERE c."otp_template" IS NOT NULL AND length(trim(c."otp_template")) > 0;

UPDATE "sms_templates" t
SET "param_map" = CASE
    WHEN c."adapter" = 'smsir' THEN
        jsonb_build_object(
            'code',
            jsonb_build_object(
                'param',
                COALESCE(NULLIF(trim(c."settings_json"->>'otpParamName'), ''), 'Code'),
                'type',
                'string'
            )
        )
    WHEN c."adapter" = 'ippanel' THEN
        jsonb_build_object(
            'code',
            jsonb_build_object(
                'param',
                COALESCE(NULLIF(trim(c."settings_json"->>'otpParamName'), ''), 'code'),
                'type',
                'number'
            )
        )
    ELSE t."param_map"
END
FROM "sms_provider_configs" c
WHERE t."provider_id" = c."id" AND t."event_key" = 'auth.otp';