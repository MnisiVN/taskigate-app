-- Backfill wallet ledger entries for completed tasks
INSERT INTO public.wallet_ledger (wallet_id, type, amount, ref_type, ref_id, meta, created_at)
VALUES
  ('632fbc24-ad9a-4825-a843-95b9a47717a0', 'release', 600.00, 'task', '36c1d7c5-8515-4a8d-9e8f-c196549a91fc', '{"task_id": "36c1d7c5-8515-4a8d-9e8f-c196549a91fc", "backfilled": true}'::jsonb, now() - interval '10 days'),
  ('632fbc24-ad9a-4825-a843-95b9a47717a0', 'release', 350.00, 'task', 'cb53fcaf-856a-44c0-9d41-0b9ad0b03364', '{"task_id": "cb53fcaf-856a-44c0-9d41-0b9ad0b03364", "backfilled": true}'::jsonb, now() - interval '9 days'),
  ('632fbc24-ad9a-4825-a843-95b9a47717a0', 'release', 400.00, 'task', 'ab3ee5c7-3ba2-4bf4-a610-13804e99def9', '{"task_id": "ab3ee5c7-3ba2-4bf4-a610-13804e99def9", "backfilled": true}'::jsonb, now() - interval '8 days'),
  ('632fbc24-ad9a-4825-a843-95b9a47717a0', 'release', 700.00, 'task', '4bdedee0-6ea7-4e1c-8310-0913c1ba7130', '{"task_id": "4bdedee0-6ea7-4e1c-8310-0913c1ba7130", "backfilled": true}'::jsonb, now() - interval '7 days'),
  ('632fbc24-ad9a-4825-a843-95b9a47717a0', 'release', 2300.00, 'task', 'ce56c23e-89bc-4e9f-9ff5-0dda90b610e9', '{"task_id": "ce56c23e-89bc-4e9f-9ff5-0dda90b610e9", "backfilled": true}'::jsonb, now() - interval '15 days'),
  ('632fbc24-ad9a-4825-a843-95b9a47717a0', 'release', 5000.00, 'task', 'dcde66b0-019a-4ce6-8d41-18469aa52842', '{"task_id": "dcde66b0-019a-4ce6-8d41-18469aa52842", "backfilled": true}'::jsonb, now() - interval '20 days')
ON CONFLICT DO NOTHING;