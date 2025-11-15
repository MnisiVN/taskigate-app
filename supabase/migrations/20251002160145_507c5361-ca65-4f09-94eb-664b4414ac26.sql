-- Update existing tasks to ensure they work with the current system

-- First, ensure all tasks have proper attachments array (not null)
UPDATE public.tasks
SET attachments = COALESCE(attachments, '{}')
WHERE attachments IS NULL;

-- Update tasks with old category names to match service subcategories
-- Map common category names to their subcategory slugs
UPDATE public.tasks
SET category = CASE
  WHEN category ILIKE '%web%development%' OR category ILIKE '%website%' THEN 'web-development'
  WHEN category ILIKE '%mobile%' OR category ILIKE '%app%development%' THEN 'mobile-app-development'
  WHEN category ILIKE '%graphic%design%' OR category ILIKE '%logo%' THEN 'graphic-design'
  WHEN category ILIKE '%content%writing%' OR category ILIKE '%blog%' THEN 'content-writing'
  WHEN category ILIKE '%social%media%' OR category ILIKE '%digital%marketing%' THEN 'social-media-management'
  WHEN category ILIKE '%seo%' THEN 'seo-services'
  WHEN category ILIKE '%video%' THEN 'video-editing'
  WHEN category ILIKE '%photography%' THEN 'photography'
  WHEN category ILIKE '%data%entry%' THEN 'data-entry'
  WHEN category ILIKE '%virtual%assistant%' THEN 'virtual-assistant'
  WHEN category ILIKE '%accounting%' OR category ILIKE '%bookkeeping%' THEN 'bookkeeping'
  WHEN category ILIKE '%translation%' THEN 'translation'
  WHEN category ILIKE '%tutoring%' OR category ILIKE '%teaching%' THEN 'tutoring'
  WHEN category ILIKE '%cleaning%' THEN 'cleaning'
  WHEN category ILIKE '%moving%' OR category ILIKE '%delivery%' THEN 'moving-delivery'
  WHEN category ILIKE '%handyman%' OR category ILIKE '%repair%' THEN 'handyman'
  WHEN category ILIKE '%plumbing%' THEN 'plumbing'
  WHEN category ILIKE '%electrical%' THEN 'electrical-work'
  WHEN category ILIKE '%painting%' THEN 'painting'
  WHEN category ILIKE '%gardening%' OR category ILIKE '%landscaping%' THEN 'gardening-landscaping'
  ELSE category
END
WHERE category IS NOT NULL;

-- Set a default category for tasks without one
UPDATE public.tasks
SET category = 'general-services'
WHERE category IS NULL OR category = '';

-- Ensure all task locations are properly set
UPDATE public.tasks
SET location = COALESCE(NULLIF(location, ''), 'Remote')
WHERE location IS NULL OR location = '';

-- Ensure all tasks have a valid status
UPDATE public.tasks
SET status = COALESCE(status, 'open')
WHERE status IS NULL;