-- Create user_role type
CREATE TYPE user_role AS ENUM ('consumer', 'retailer', 'wholesaler');

-- Create profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL,
  updated_at TIMESTAMPTZ
);

-- Create shops table
CREATE TABLE shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shop_name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create products table
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10, 2) NOT NULL,
  category TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Function to create a profile for a new user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, role)
  VALUES (new.id, (new.raw_user_meta_data->>'role')::user_role);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call the function when a new user is created
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Set up Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Policies for profiles
CREATE POLICY "Public profiles are viewable by everyone." ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile." ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update their own profile." ON profiles FOR UPDATE USING (auth.uid() = id);

-- Policies for shops
CREATE POLICY "Shops are viewable by everyone." ON shops FOR SELECT USING (true);
CREATE POLICY "Retailers and Wholesalers can create shops." ON shops FOR INSERT WITH CHECK (
  auth.uid() = owner_id AND
  (SELECT role FROM profiles WHERE id = auth.uid()) IN ('retailer', 'wholesaler')
);
CREATE POLICY "Shop owners can update their own shop." ON shops FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Shop owners can delete their own shop." ON shops FOR DELETE USING (auth.uid() = owner_id);

-- Policies for products
CREATE POLICY "Products are viewable by everyone." ON products FOR SELECT USING (true);
CREATE POLICY "Shop owners can insert products." ON products FOR INSERT WITH CHECK (
  (SELECT owner_id FROM shops WHERE id = shop_id) = auth.uid()
);
CREATE POLICY "Shop owners can update their products." ON products FOR UPDATE USING (
  (SELECT owner_id FROM shops WHERE id = shop_id) = auth.uid()
);
CREATE POLICY "Shop owners can delete their products." ON products FOR DELETE USING (
  (SELECT owner_id FROM shops WHERE id = shop_id) = auth.uid()
);

-- Create a storage bucket for uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('uploads', 'uploads', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/gif'])
ON CONFLICT (id) DO NOTHING;

-- Policies for storage bucket 'uploads'
CREATE POLICY "Authenticated users can view uploads." ON storage.objects FOR SELECT
USING ( bucket_id = 'uploads' AND auth.role() = 'authenticated' );

CREATE POLICY "Authenticated users can upload files." ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'uploads' AND auth.role() = 'authenticated' );

CREATE POLICY "Users can update their own files." ON storage.objects FOR UPDATE
USING ( bucket_id = 'uploads' AND auth.uid() = owner );

CREATE POLICY "Users can delete their own files." ON storage.objects FOR DELETE
USING ( bucket_id = 'uploads' AND auth.uid() = owner );
