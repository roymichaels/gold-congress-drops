
-- Platform settings key-value store
CREATE TABLE public.platform_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- Anyone can read settings
CREATE POLICY "Anyone can read platform settings"
ON public.platform_settings FOR SELECT
USING (true);

-- Only platform admins can manage
CREATE POLICY "Platform admins can manage settings"
ON public.platform_settings FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed default
INSERT INTO public.platform_settings (key, value) VALUES
  ('onboard_contact_telegram', ''),
  ('onboard_contact_message', 'לאחר התשלום, שלח הודעה ליוזר הבא בטלגרם כדי לקבל אישור:');
