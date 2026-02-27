
-- Add group_key to categories for dynamic grouping (replaces hardcoded groupDefs)
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS group_key text;

-- Seed group_key values for existing categories
UPDATE public.categories SET group_key = 'top' WHERE name_en IN ('TOP IMPORTED', 'TOP LARGE', 'TOP MEDIUM', 'TOP SMALL');
UPDATE public.categories SET group_key = 'boutique' WHERE name_en IN ('BOUTIQUE PREMIUM', 'BOUTIQUE', 'SMALL BOUTIQUE');
UPDATE public.categories SET group_key = 'vapes' WHERE name_en IN ('VAPES', '2ML VAPES', 'CARTS');
