-- Enable RLS for the storage.objects table
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- -----------------------------
-- Policies for 'avatars' bucket
-- -----------------------------

-- 1. Allow public read access to all files in the 'avatars' bucket
CREATE POLICY "Allow public read access on avatars"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'avatars');

-- 2. Allow authenticated users to upload their own avatar
CREATE POLICY "Allow authenticated user to insert their own avatar"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'avatars' AND
  auth.uid() = (storage.foldername(name))[1]::uuid
);

-- 3. Allow authenticated users to update their own avatar
CREATE POLICY "Allow authenticated user to update their own avatar"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'avatars' AND
  auth.uid() = (storage.foldername(name))[1]::uuid
);

-- 4. Allow authenticated users to delete their own avatar
CREATE POLICY "Allow authenticated user to delete their own avatar"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'avatars' AND
  auth.uid() = (storage.foldername(name))[1]::uuid
);


-- -----------------------------
-- Policies for 'shops' bucket
-- -----------------------------

-- 1. Allow public read access to all files in the 'shops' bucket
CREATE POLICY "Allow public read access on shops"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'shops');

-- 2. Allow shop owners to upload images for their shop
CREATE POLICY "Allow shop owner to insert shop images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'shops' AND
    auth.uid() IN (
        SELECT owner_id FROM public.shops WHERE id = (storage.foldername(name))[2]::uuid
    )
);

-- 3. Allow shop owners to update images for their shop
CREATE POLICY "Allow shop owner to update shop images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
    bucket_id = 'shops' AND
    auth.uid() IN (
        SELECT owner_id FROM public.shops WHERE id = (storage.foldername(name))[2]::uuid
    )
);

-- 4. Allow shop owners to delete images for their shop
CREATE POLICY "Allow shop owner to delete shop images"
ON storage.objects FOR DELETE
TO authenticated
USING (
    bucket_id = 'shops' AND
    auth.uid() IN (
        SELECT owner_id FROM public.shops WHERE id = (storage.foldername(name))[2]::uuid
    )
);


-- -----------------------------
-- Policies for 'products' bucket
-- -----------------------------

-- 1. Allow public read access to all files in the 'products' bucket
CREATE POLICY "Allow public read access on products"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'products');


-- 2. Allow shop owners to upload product images
-- Path is expected to be: {user_id}/{product_id}/{filename}
CREATE POLICY "Allow shop owners to insert product images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'products' AND
    auth.uid() = (storage.foldername(name))[1]::uuid
);

-- 3. Allow shop owners to update their product images
CREATE POLICY "Allow shop owners to update product images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
    bucket_id = 'products' AND
    auth.uid() = (storage.foldername(name))[1]::uuid
);

-- 4. Allow shop owners to delete their product images
CREATE POLICY "Allow shop owners to delete product images"
ON storage.objects FOR DELETE
TO authenticated
USING (
    bucket_id = 'products' AND
    auth.uid() = (storage.foldername(name))[1]::uuid
);
