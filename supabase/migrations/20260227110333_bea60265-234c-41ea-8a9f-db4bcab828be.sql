
-- Allow users to read their own roles
DROP POLICY IF EXISTS "No direct access to user_roles" ON public.user_roles;

CREATE POLICY "Users can view own roles"
ON public.user_roles FOR SELECT
USING (user_id = auth.uid());

-- Platform admins can manage all roles
CREATE POLICY "Platform admins can manage roles"
ON public.user_roles FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));
