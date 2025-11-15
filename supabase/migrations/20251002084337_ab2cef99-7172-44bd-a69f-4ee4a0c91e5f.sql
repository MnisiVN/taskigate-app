-- Create service categories table
CREATE TABLE public.service_categories (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create service subcategories table
CREATE TABLE public.service_subcategories (
  id INTEGER PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES public.service_categories(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  regulated BOOLEAN DEFAULT false,
  ruleset_ref TEXT,
  search_tags TEXT[] DEFAULT '{}',
  scoping_questions TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create price hints table
CREATE TABLE public.service_price_hints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subcategory_slug TEXT NOT NULL REFERENCES public.service_subcategories(slug) ON DELETE CASCADE,
  currency TEXT NOT NULL DEFAULT 'ZAR',
  basis TEXT NOT NULL, -- 'hourly', 'fixed', 'hourly_or_fixed'
  hourly_min NUMERIC,
  hourly_max NUMERIC,
  fixed_min NUMERIC,
  fixed_max NUMERIC,
  callout_min NUMERIC,
  callout_max NUMERIC,
  per_unit_min NUMERIC,
  per_unit_max NUMERIC,
  unit_type TEXT, -- 'm2', 'meter', 'km', etc
  labour_only BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes
CREATE INDEX idx_service_subcategories_category_id ON public.service_subcategories(category_id);
CREATE INDEX idx_service_subcategories_slug ON public.service_subcategories(slug);
CREATE INDEX idx_service_subcategories_search_tags ON public.service_subcategories USING GIN(search_tags);
CREATE INDEX idx_service_price_hints_subcategory ON public.service_price_hints(subcategory_slug);

-- Enable RLS
ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_price_hints ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Everyone can view active services
CREATE POLICY "Anyone can view active categories"
ON public.service_categories FOR SELECT
USING (is_active = true);

CREATE POLICY "Anyone can view active subcategories"
ON public.service_subcategories FOR SELECT
USING (is_active = true);

CREATE POLICY "Anyone can view price hints"
ON public.service_price_hints FOR SELECT
USING (true);

-- Admins can manage all service data
CREATE POLICY "Admins can manage categories"
ON public.service_categories FOR ALL
USING (get_user_role(auth.uid()) = 'admin'::app_role);

CREATE POLICY "Admins can manage subcategories"
ON public.service_subcategories FOR ALL
USING (get_user_role(auth.uid()) = 'admin'::app_role);

CREATE POLICY "Admins can manage price hints"
ON public.service_price_hints FOR ALL
USING (get_user_role(auth.uid()) = 'admin'::app_role);

-- Add triggers for updated_at
CREATE TRIGGER update_service_categories_updated_at
BEFORE UPDATE ON public.service_categories
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_service_subcategories_updated_at
BEFORE UPDATE ON public.service_subcategories
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_service_price_hints_updated_at
BEFORE UPDATE ON public.service_price_hints
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();