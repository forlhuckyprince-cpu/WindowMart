-- Drop the function if it exists, to avoid conflicts from the previous attempt.
DROP FUNCTION IF EXISTS get_shops_with_avg_price();

-- Create the view to calculate the average price of products for each shop.
CREATE OR REPLACE VIEW public.shop_with_avg_price AS
SELECT
    s.*,
    COALESCE(avg(p.price), 0) as average_price
FROM
    public.shops s
LEFT JOIN
    public.products p ON s.id = p.shop_id
GROUP BY
    s.id;
