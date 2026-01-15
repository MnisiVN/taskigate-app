-- Add image_url column to service_subcategories for storing generated subcategory images
ALTER TABLE service_subcategories 
ADD COLUMN image_url TEXT;