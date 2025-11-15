-- Enable pg_cron extension for scheduled jobs
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Enable pg_net extension for HTTP requests
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Create a new escrow status for expired payments
-- (This will already exist from previous migrations, but we add it here for completeness)
-- ALTER TYPE escrow_status ADD VALUE IF NOT EXISTS 'expired';

-- Schedule cleanup job to run every 6 hours
-- This will check for escrows that have been in pendingDeposit for more than 48 hours
SELECT cron.schedule(
  'cleanup-expired-escrows',
  '0 */6 * * *', -- Every 6 hours at minute 0
  $$
  SELECT
    net.http_post(
        url:='https://codkznebkadgicufxwek.supabase.co/functions/v1/cleanup-expired-escrows',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNvZGt6bmVia2FkZ2ljdWZ4d2VrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg3NDYyODMsImV4cCI6MjA3NDMyMjI4M30.SMtXfmXffGhrD_1aK1IXEH4NcoM_S8hhGZcp0J-YjVg"}'::jsonb,
        body:=concat('{"time": "', now(), '"}')::jsonb
    ) as request_id;
  $$
);