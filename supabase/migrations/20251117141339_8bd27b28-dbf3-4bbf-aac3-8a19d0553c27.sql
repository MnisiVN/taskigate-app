-- Add requirements field to tasks table to store task requirements as an array
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS requirements text[] DEFAULT '{}';

-- Add comment to document the column
COMMENT ON COLUMN public.tasks.requirements IS 'Array of task requirements or prerequisites (e.g., "Own tools", "Experienced with X", "Available on specific dates")';
