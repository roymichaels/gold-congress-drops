
-- Add separate contact fields for WhatsApp and Telegram
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS contact_whatsapp text;
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS contact_telegram text;
