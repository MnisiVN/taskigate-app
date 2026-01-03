-- Add missing wallet entry types (must be committed before use)
ALTER TYPE wallet_entry_type ADD VALUE IF NOT EXISTS 'hold';
ALTER TYPE wallet_entry_type ADD VALUE IF NOT EXISTS 'release_hold';
ALTER TYPE wallet_entry_type ADD VALUE IF NOT EXISTS 'release_payout';
ALTER TYPE wallet_entry_type ADD VALUE IF NOT EXISTS 'credit';
ALTER TYPE wallet_entry_type ADD VALUE IF NOT EXISTS 'debit';
ALTER TYPE wallet_entry_type ADD VALUE IF NOT EXISTS 'adjustment';