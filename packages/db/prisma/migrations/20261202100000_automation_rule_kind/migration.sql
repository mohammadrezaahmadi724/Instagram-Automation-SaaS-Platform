-- Phase 07c-1: categorize automation rules (auto, form, showcase, faq, payment)
CREATE TYPE "automation_rule_kind" AS ENUM ('AUTO', 'FORM', 'SHOWCASE', 'FAQ', 'PAYMENT');

ALTER TABLE "automation_rules"
ADD COLUMN "rule_kind" "automation_rule_kind" NOT NULL DEFAULT 'AUTO';