-- Enable pg_cron extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule the auto-approve-completions function to run every minute
SELECT cron.schedule(
  'auto-approve-task-completions',
  '* * * * *', -- Run every minute
  $$
  SELECT
    net.http_post(
        url:='https://codkznebkadgicufxwek.supabase.co/functions/v1/auto-approve-completions',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNvZGt6bmVia2FkZ2ljdWZ4d2VrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg3NDYyODMsImV4cCI6MjA3NDMyMjI4M30.SMtXfmXffGhrD_1aK1IXEH4NcoM_S8hhGZcp0J-YjVg"}'::jsonb
    ) as request_id;
  $$
);