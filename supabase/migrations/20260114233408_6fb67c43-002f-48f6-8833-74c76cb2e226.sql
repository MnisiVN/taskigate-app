-- Fix tasks with incorrect category slugs from seasonal suggestions

-- Fix "Summer Garden Makeover" - should be lawn-garden-care, not door-repairs-hardware
UPDATE tasks 
SET category_slug = 'lawn-garden-care' 
WHERE id = '97351a03-1710-4168-84b8-b7b8e182b18b';

-- Fix "Summer Pool Cleaning" - should be pool-maintenance, not door-repairs-hardware
UPDATE tasks 
SET category_slug = 'pool-maintenance' 
WHERE id = '0a40ad3d-a39e-4e41-aa2f-82066f27e8df';