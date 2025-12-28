-- Add RLS policy for admins to view and manage all amendments
CREATE POLICY "Admins can view and manage all amendments"
ON public.amendments
FOR ALL
USING (get_user_role(auth.uid()) = 'admin'::app_role)
WITH CHECK (get_user_role(auth.uid()) = 'admin'::app_role);