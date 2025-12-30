-- Drop the dependent view first
DROP VIEW IF EXISTS public.shop_with_owner_role;

-- Now, drop the column from the shops table
ALTER TABLE public.shops DROP COLUMN IF EXISTS shop_type;

-- Recreate the view correctly without the shop_type column from the shops table,
-- instead joining with profiles to get the role.
CREATE OR REPLACE VIEW public.shop_with_owner_role AS
SELECT
  s.id,
  s.created_at,
  s.shop_name,
  s.description,
  s.category,
  s.owner_id,
  s.latitude,
  s.longitude,
  s.image_url,
  p.role
FROM
  shops s
JOIN
  profiles p ON s.owner_id = p.id;
