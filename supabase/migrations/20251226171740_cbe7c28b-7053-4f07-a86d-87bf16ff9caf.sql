-- Add platform_fee_percent column to escrows table
-- This stores the fee percentage applied at the time of bid acceptance
ALTER TABLE public.escrows ADD COLUMN platform_fee_percent numeric;

-- Add a comment for documentation
COMMENT ON COLUMN public.escrows.platform_fee_percent IS 'Platform fee percentage applied at bid acceptance time';