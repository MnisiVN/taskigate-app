-- Create tasker_skills junction table
CREATE TABLE public.tasker_skills (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tasker_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  subcategory_id INTEGER NOT NULL REFERENCES service_subcategories(id) ON DELETE CASCADE,
  experience_years INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(tasker_id, subcategory_id)
);

-- Create tasker_portfolio table for portfolio images
CREATE TABLE public.tasker_portfolio (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tasker_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  title TEXT,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create tasker_availability table
CREATE TABLE public.tasker_availability (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tasker_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0=Sunday, 6=Saturday
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create tasker_service_areas table for service areas with pricing
CREATE TABLE public.tasker_service_areas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tasker_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  subcategory_id INTEGER NOT NULL REFERENCES service_subcategories(id) ON DELETE CASCADE,
  location TEXT NOT NULL,
  pricing_type TEXT NOT NULL CHECK (pricing_type IN ('hourly', 'fixed', 'per_unit')),
  rate NUMERIC NOT NULL CHECK (rate >= 0),
  currency TEXT NOT NULL DEFAULT 'ZAR',
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(tasker_id, subcategory_id, location)
);

-- Enable RLS on all tables
ALTER TABLE public.tasker_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasker_portfolio ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasker_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasker_service_areas ENABLE ROW LEVEL SECURITY;

-- RLS Policies for tasker_skills
CREATE POLICY "Taskers can manage own skills"
  ON public.tasker_skills
  FOR ALL
  USING (auth.uid() = tasker_id)
  WITH CHECK (auth.uid() = tasker_id);

CREATE POLICY "Anyone can view tasker skills"
  ON public.tasker_skills
  FOR SELECT
  USING (true);

-- RLS Policies for tasker_portfolio
CREATE POLICY "Taskers can manage own portfolio"
  ON public.tasker_portfolio
  FOR ALL
  USING (auth.uid() = tasker_id)
  WITH CHECK (auth.uid() = tasker_id);

CREATE POLICY "Anyone can view tasker portfolio"
  ON public.tasker_portfolio
  FOR SELECT
  USING (true);

-- RLS Policies for tasker_availability
CREATE POLICY "Taskers can manage own availability"
  ON public.tasker_availability
  FOR ALL
  USING (auth.uid() = tasker_id)
  WITH CHECK (auth.uid() = tasker_id);

CREATE POLICY "Anyone can view tasker availability"
  ON public.tasker_availability
  FOR SELECT
  USING (true);

-- RLS Policies for tasker_service_areas
CREATE POLICY "Taskers can manage own service areas"
  ON public.tasker_service_areas
  FOR ALL
  USING (auth.uid() = tasker_id)
  WITH CHECK (auth.uid() = tasker_id);

CREATE POLICY "Anyone can view active service areas"
  ON public.tasker_service_areas
  FOR SELECT
  USING (is_active = true OR auth.uid() = tasker_id);

-- Create indexes for better performance
CREATE INDEX idx_tasker_skills_tasker_id ON public.tasker_skills(tasker_id);
CREATE INDEX idx_tasker_skills_subcategory_id ON public.tasker_skills(subcategory_id);
CREATE INDEX idx_tasker_portfolio_tasker_id ON public.tasker_portfolio(tasker_id);
CREATE INDEX idx_tasker_availability_tasker_id ON public.tasker_availability(tasker_id);
CREATE INDEX idx_tasker_availability_day ON public.tasker_availability(day_of_week);
CREATE INDEX idx_tasker_service_areas_tasker_id ON public.tasker_service_areas(tasker_id);
CREATE INDEX idx_tasker_service_areas_subcategory_id ON public.tasker_service_areas(subcategory_id);
CREATE INDEX idx_tasker_service_areas_active ON public.tasker_service_areas(is_active);

-- Trigger for updated_at
CREATE TRIGGER update_tasker_availability_updated_at
  BEFORE UPDATE ON public.tasker_availability
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tasker_service_areas_updated_at
  BEFORE UPDATE ON public.tasker_service_areas
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();