-- Create task_templates table
CREATE TABLE IF NOT EXISTS public.task_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  icon_name text NOT NULL,
  subcategory_slug text NOT NULL REFERENCES public.service_subcategories(slug) ON DELETE CASCADE,
  description text NOT NULL,
  min_budget numeric NOT NULL,
  max_budget numeric NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create indexes for faster lookups
CREATE INDEX idx_task_templates_subcategory_slug ON public.task_templates(subcategory_slug);
CREATE INDEX idx_task_templates_is_active ON public.task_templates(is_active);
CREATE INDEX idx_task_templates_sort_order ON public.task_templates(sort_order);

-- Enable RLS
ALTER TABLE public.task_templates ENABLE ROW LEVEL SECURITY;

-- Allow anyone to view active templates
CREATE POLICY "Anyone can view active templates"
  ON public.task_templates
  FOR SELECT
  USING (is_active = true);

-- Admins can manage templates
CREATE POLICY "Admins can manage templates"
  ON public.task_templates
  FOR ALL
  USING (get_user_role(auth.uid()) = 'admin')
  WITH CHECK (get_user_role(auth.uid()) = 'admin');

-- Add trigger for updated_at
CREATE TRIGGER update_task_templates_updated_at
  BEFORE UPDATE ON public.task_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert template data with correct subcategory slugs
INSERT INTO public.task_templates (slug, title, icon_name, subcategory_slug, description, min_budget, max_budget, sort_order) VALUES
('handyman', 'General Handyman Services', 'Wrench', 'handyman-odd-jobs', 'I need help with small repairs and fixes around my home. This includes fixing loose handles, mounting items, minor adjustments, and general handyman work.', 300, 800, 1),
('painting', 'Interior Painting Project', 'Paintbrush', 'interior-exterior-paint', 'I need professional painting services for interior walls, ceilings, or rooms. This includes surface preparation, priming, and quality painting work.', 1500, 5000, 2),
('moving', 'Moving & Furniture Help', 'Truck', 'man-with-bakkie', 'I need assistance with moving furniture and items. This includes loading, transportation, and unloading. Heavy lifting and careful handling required.', 500, 2000, 3),
('cleaning', 'House Cleaning Service', 'Sparkles', 'standard-deep-clean', 'I need thorough house cleaning services. This includes dusting, vacuuming, mopping, bathroom cleaning, kitchen cleaning, and general tidying.', 400, 1200, 4),
('electrical', 'Electrical Work & Repairs', 'Zap', 'electrical-fault-finding', 'I need qualified electrical services including fixture installation, outlet repairs, switch replacement, or fixing electrical issues. Safety and compliance required.', 500, 2500, 5),
('plumbing', 'Plumbing Repair Services', 'Droplet', 'plumbing-leaks-repairs', 'I need professional plumbing services to fix leaks, install fixtures, repair pipes, or address plumbing issues. Quick response and quality work needed.', 600, 2000, 6),
('carpentry', 'Carpentry & Woodwork', 'Hammer', 'custom-cabinets-shelves', 'I need skilled carpentry services for custom furniture, repairs, or installations. Quality craftsmanship and attention to detail required.', 800, 3000, 7),
('gardening', 'Garden Maintenance', 'Trees', 'garden-maintenance', 'I need regular garden maintenance including lawn mowing, hedge trimming, weeding, and general garden upkeep.', 300, 1000, 8),
('delivery', 'Delivery & Collection', 'Package', 'courier-parcel-delivery', 'I need reliable delivery or collection services for items. This includes pickup from one location and delivery to another.', 200, 800, 9),
('photography', 'Event Photography', 'Camera', 'photography', 'I need professional photography services for an event. This includes taking high-quality photos and basic editing.', 1500, 5000, 10),
('tutoring', 'Academic Tutoring', 'Book', 'tutoring-caps-ieb', 'I need qualified tutoring services for academic subjects. Patient, knowledgeable tutor who can explain concepts clearly.', 200, 600, 11),
('tech-support', 'Tech Support & Setup', 'Laptop', 'wifi-network-setup', 'I need help with computer setup, troubleshooting, or technical issues. This includes hardware and software support.', 400, 1500, 12);