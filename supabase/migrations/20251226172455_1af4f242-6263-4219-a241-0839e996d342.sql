-- Backfill platform_fee_percent for existing escrows with 14% (conservative historical rate)
UPDATE public.escrows
SET platform_fee_percent = 14.0
WHERE platform_fee_percent IS NULL;