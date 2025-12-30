
CREATE OR REPLACE VIEW public.shop_with_owner_role AS
SELECT
  s.*,
  p.role
FROM
  public.shops s
  LEFT JOIN public.profiles p ON s.owner_id = p.id;
