
-- 1. Fix profiles: restrict SELECT to own profile only (+ store admins can see customer profiles for orders)
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = id);

-- Allow store admins to view profiles of customers who ordered from their store
CREATE POLICY "Store admins can view customer profiles"
ON public.profiles FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.orders o
    JOIN public.user_roles ur ON ur.store_id = o.store_id
    WHERE o.customer_id = profiles.id
      AND ur.user_id = auth.uid()
      AND ur.role = 'admin'
  )
);

-- 2. Add rate limiting index for store_applications (prevent spam)
CREATE INDEX IF NOT EXISTS idx_store_applications_user_created 
ON public.store_applications(user_id, created_at DESC);

-- 3. Add unique constraint on store slug to prevent conflicts
ALTER TABLE public.stores ADD CONSTRAINT stores_slug_unique UNIQUE (slug);
ALTER TABLE public.store_applications ADD CONSTRAINT store_applications_slug_unique UNIQUE (slug);
