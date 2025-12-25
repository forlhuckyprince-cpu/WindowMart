-- Enable RLS for all storage buckets
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Create policies for the 'avatars' bucket
CREATE POLICY "Allow authenticated user to upload their own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars' AND
    auth.uid() = (storage.foldername(name))[1]::uuid
  );

CREATE POLICY "Allow authenticated user to update their own avatar"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'avatars' AND
    auth.uid() = (storage.foldername(name))[1]::uuid
  );

CREATE POLICY "Allow authenticated user to delete their own avatar"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'avatars' AND
    auth.uid() = (storage.foldername(name))[1]::uuid
  );

CREATE POLICY "Allow public read access to avatars"
  ON storage.objects FOR SELECT
  USING ( bucket_id = 'avatars' );


-- Create policies for the 'shops' bucket
CREATE POLICY "Allow shop owner to upload shop images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'shops' AND
    auth.role() = 'authenticated' AND
    (SELECT owner_id FROM public.shops WHERE id = (storage.foldername(name))[2]::uuid) = auth.uid()
  );

CREATE POLICY "Allow shop owner to update shop images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'shops' AND
    auth.role() = 'authenticated' AND
    (SELECT owner_id FROM public.shops WHERE id = (storage.foldername(name))[2]::uuid) = auth.uid()
  );

CREATE POLICY "Allow shop owner to delete shop images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'shops' AND
    auth.role() = 'authenticated' AND
    (SELECT owner_id FROM public.shops WHERE id = (storage.foldername(name))[2]::uuid) = auth.uid()
  );

CREATE POLICY "Allow public read access to shop images"
  ON storage.objects FOR SELECT
  USING ( bucket_id = 'shops' );

-- Create policies for the 'products' bucket
CREATE POLICY "Allow shop owner to upload product images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'products' AND
    auth.role() = 'authenticated' AND
    (
        SELECT s.owner_id
        FROM public.products p
        JOIN public.shops s ON p.shop_id = s.id
        WHERE p.id = (storage.foldername(name))[2]::uuid
    ) = auth.uid()
  );

CREATE POLICY "Allow shop owner to update product images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'products' AND
    auth.role() = 'authenticated' AND
    (
        SELECT s.owner_id
        FROM public.products p
        JOIN public.shops s ON p.shop_id = s.id
        WHERE p.id = (storage.foldername(name))[2]::uuid
    ) = auth.uid()
  );

CREATE POLICY "Allow shop owner to delete product images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'products' AND
    auth.role() = 'authenticated' AND
    (
        SELECT s.owner_id
        FROM public.products p
        JOIN public.shops s ON p.shop_id = s.id
        WHERE p.id = (storage.foldername(name))[2]::uuid
    ) = auth.uid()
  );

CREATE POLICY "Allow public read access to product images"
  ON storage.objects FOR SELECT
  USING ( bucket_id = 'products' );
