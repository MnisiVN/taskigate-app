-- Add category_slug field to tasks table to store parent category for filtering
ALTER TABLE public.tasks
ADD COLUMN category_slug text;

-- Create index for better query performance
CREATE INDEX idx_tasks_category_slug ON public.tasks(category_slug);

-- Update existing tasks to populate category_slug from their subcategory's parent category
-- This will need manual update or can be left null for existing tasks
UPDATE public.tasks t
SET category_slug = sc.slug
FROM public.service_subcategories ss
JOIN public.service_categories sc ON ss.category_id = sc.id
WHERE t.category = ss.slug;