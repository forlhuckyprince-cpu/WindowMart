
-- Enable Row Level Security for storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to prevent errors on re-run
DROP POLICY IF EXISTS "public_avatars_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "user_avatars_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "user_avatars_update_policy" ON storage.objects;
DROP POLICY IF EXISTS "user_avatars_delete_policy" ON storage.objects;

DROP POLICY IF EXISTS "public_shops_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "owner_shops_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "owner_shops_update_policy" ON storage.objects;
DROP POLICY IF EXISTS "owner_shops_delete_policy" ON storage.objects;

DROP POLICY IF EXISTS "public_products_select_policy" ON storage.objects;
DROP POLICY IF EXISTS "owner_products_insert_policy" ON storage.objects;
DROP POLICY IF EXISTS "owner_products_update_policy" ON storage.objects;
DROP POLICY IF EXISTS "owner_products_delete_policy" ON storage.objects;

DROP FUNCTION IF EXISTS is_shop_owner(uuid);

-- AVATARS BUCKET
-- 1. All users can view avatars
CREATE POLICY "public_avatars_select_policy" ON storage.objects
FOR SELECT USING ( bucket_id = 'avatars' );

-- 2. User can upload their own avatar
CREATE POLICY "user_avatars_insert_policy" ON storage.objects
FOR INSERT WITH CHECK ( bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1] );

-- 3. User can update their own avatar
CREATE POLICY "user_avatars_update_policy" ON storage.objects
FOR UPDATE WITH CHECK ( bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1] );

-- 4. User can delete their own avatar
CREATE POLICY "user_avatars_delete_policy" ON storage.objects
FOR DELETE USING ( bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1] );


-- SHOPS BUCKET
-- Helper function to check shop ownership
CREATE OR REPLACE FUNCTION is_shop_owner(shop_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.shops
    WHERE id = shop_id AND owner_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER;


-- 1. Public can view shop images
CREATE POLICY "public_shops_select_policy" ON storage.objects
FOR SELECT USING ( bucket_id = 'shops' );

-- 2. Owner can insert images for their shop
-- Assumes path is: owner_id/shop_id/image.jpg
CREATE POLICY "owner_shops_insert_policy" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'shops'
  AND auth.uid()::text = (storage.foldername(name))[1]
  AND is_shop_owner(((storage.foldername(name))[2])::uuid)
);

-- 3. Owner can update images for their shop
CREATE POLICY "owner_shops_update_policy" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'shops'
  AND auth.uid()::text = (storage.foldername(name))[1]
  AND is_shop_owner(((storage.foldername(name))[2])::uuid)
);

-- 4. Owner can delete images for their shop
CREATE POLICY "owner_shops_delete_policy" ON storage.objects
FOR DELETE USING (
  bucket_id = 'shops'
  AND auth.uid()::text = (storage.foldername(name))[1]
  AND is_shop_owner(((storage.foldername(name))[2])::uuid)
);


-- PRODUCTS BUCKET
-- 1. Public can view product images
CREATE POLICY "public_products_select_policy" ON storage.objects
FOR SELECT USING ( bucket_id = 'products' );

-- 2. Owner can insert product images
-- Assumes path is owner_id/product_id/image.jpg
CREATE POLICY "owner_products_insert_policy" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'products'
  AND auth.uid() = (
    SELECT s.owner_id FROM public.products p
    JOIN public.shops s ON p.shop_id = s.id
    WHERE p.id = ((storage.foldername(name))[2])::uuid
  )
);

-- 3. Owner can update product images
CREATE POLICY "owner_products_update_policy" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'products'
  AND auth.uid() = (
    SELECT s.owner_id FROM public.products p
    JOIN public.shops s ON p.shop_id = s.id
    WHERE p.id = ((storage.foldername(name))[2])::uuid
  )
);

-- 4. Owner can delete product images
CREATE POLICY "owner_products_delete_policy" ON storage.objects
FOR DELETE USING (
  bucket_id = 'products'
  AND auth.uid() = (
    SELECT s.owner_id FROM public.products p
    JOIN public.shops s ON p.shop_id = s.id
    WHERE p.id = ((storage.foldername(name))[2])::uuid
  )
);

-- Function to get shops with average product price
CREATE OR REPLACE FUNCTION get_shops_with_avg_price()
RETURNS TABLE (
    id uuid,
    created_at timestamptz,
    shop_name text,
    description text,
    category text,
    owner_id uuid,
    image_url text,
    latitude double precision,
    longitude double precision,
    average_price double precision,
    favorites json
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        s.id,
        s.created_at,
        s.shop_name,
        s.description,
        s.category,
        s.owner_id,
        s.image_url,
        s.latitude,
        s.longitude,
        COALESCE(p_avg.avg_price, 0) as average_price,
        (SELECT json_agg(fav) FROM public.favorites fav WHERE fav.shop_id = s.id) as favorites
    FROM
        public.shops s
    LEFT JOIN (
        SELECT
            shop_id,
            AVG(price) as avg_price
        FROM
            public.products
        GROUP BY
            shop_id
    ) p_avg ON s.id = p_avg.shop_id;
END;
$$ LANGUAGE plpgsql;
