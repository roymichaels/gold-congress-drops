
-- Crypto payment options that platform admin configures
CREATE TABLE public.crypto_payment_options (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  coin_name TEXT NOT NULL,
  network TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.crypto_payment_options ENABLE ROW LEVEL SECURITY;

-- Anyone can view active options (for onboarding page)
CREATE POLICY "Anyone can view active crypto options"
ON public.crypto_payment_options FOR SELECT
USING (is_active = true);

-- Only platform admins can manage
CREATE POLICY "Platform admins can manage crypto options"
ON public.crypto_payment_options FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Store applications table
CREATE TYPE public.application_status AS ENUM ('pending', 'approved', 'rejected');

CREATE TABLE public.store_applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  store_name TEXT NOT NULL,
  slug TEXT NOT NULL,
  bio TEXT,
  contact_phone TEXT,
  logo_url TEXT,
  payment_option_id UUID REFERENCES public.crypto_payment_options(id),
  payment_tx_hash TEXT,
  payment_proof_url TEXT,
  status application_status NOT NULL DEFAULT 'pending',
  admin_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.store_applications ENABLE ROW LEVEL SECURITY;

-- Users can view their own applications
CREATE POLICY "Users can view own applications"
ON public.store_applications FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Users can insert their own applications
CREATE POLICY "Users can create applications"
ON public.store_applications FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- Platform admins can view all applications
CREATE POLICY "Platform admins can view all applications"
ON public.store_applications FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Platform admins can update applications (approve/reject)
CREATE POLICY "Platform admins can update applications"
ON public.store_applications FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE TRIGGER update_store_applications_updated_at
BEFORE UPDATE ON public.store_applications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
