
CREATE OR REPLACE VIEW public.shop_with_avg_price AS
SELECT
  s.*,
  COALESCE(p.average_price, 0) as average_price,
  prof.role as shop_type
FROM
  shops s
LEFT JOIN (
  SELECT
    shop_id,
    AVG(price) as average_price
  FROM
    products
  GROUP BY
    shop_id
) p ON s.id = p.shop_id
LEFT JOIN
    profiles prof ON s.owner_id = prof.id;
