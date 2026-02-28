
-- Store-scoped crypto payment options
CREATE TABLE public.store_payment_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  coin_name TEXT NOT NULL,
  network TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.store_payment_options ENABLE ROW LEVEL SECURITY;

-- Anyone can view active payment options for active stores
CREATE POLICY "Anyone can view active store payment options"
ON public.store_payment_options
FOR SELECT
USING (is_active = true);

-- Store admins can manage their payment options
CREATE POLICY "Store admins can manage payment options"
ON public.store_payment_options
FOR ALL
USING (has_store_role(auth.uid(), 'admin'::app_role, store_id))
WITH CHECK (has_store_role(auth.uid(), 'admin'::app_role, store_id));

-- Platform admins can manage all payment options
CREATE POLICY "Platform admins can manage all payment options"
ON public.store_payment_options
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Add payment_option_id to orders to track which payment method was chosen
ALTER TABLE public.orders ADD COLUMN payment_option_id UUID REFERENCES public.store_payment_options(id);
