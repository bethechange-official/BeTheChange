-- Order alerts to the admin moved from WhatsApp to email (Gmail).
-- Rename the status columns in place so existing values are kept; no data is dropped.
ALTER TABLE "orders" RENAME COLUMN "whatsappStatus" TO "emailStatus";
ALTER TABLE "orders" RENAME COLUMN "whatsappError" TO "emailError";
ALTER TABLE "orders" RENAME COLUMN "whatsappSentAt" TO "emailSentAt";
