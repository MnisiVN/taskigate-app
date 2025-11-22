-- Add INSERT policy for wallets to allow system creation during signup
CREATE POLICY "System can create wallets"
ON public.wallets
FOR INSERT
WITH CHECK (true);

-- Also allow users to insert their own wallet as fallback
CREATE POLICY "Users can insert own wallet"
ON public.wallets
FOR INSERT
WITH CHECK (auth.uid() = user_id);