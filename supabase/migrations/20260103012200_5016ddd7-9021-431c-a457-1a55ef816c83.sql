-- Add latitude and longitude columns to tasks table for distance-based filtering
ALTER TABLE public.tasks
ADD COLUMN latitude numeric NULL,
ADD COLUMN longitude numeric NULL;

-- Add index for geospatial queries
CREATE INDEX idx_tasks_location_coords ON public.tasks (latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- Add comment for documentation
COMMENT ON COLUMN public.tasks.latitude IS 'Latitude coordinate for task location';
COMMENT ON COLUMN public.tasks.longitude IS 'Longitude coordinate for task location';