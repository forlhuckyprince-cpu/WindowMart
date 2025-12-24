-- This script is idempotent, meaning it can be run multiple times without causing errors.

-- 1. Create the user_role ENUM type if it doesn't exist.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE public.user_role AS ENUM ('consumer', 'retailer', 'wholesaler');
    END IF;
END
$$;

-- 2. Create the profiles table if it doesn't exist.
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role public.user_role NOT NULL,
    updated_at timestamp with time zone
);

-- 3. Create the shops table if it doesn't exist.
CREATE TABLE IF NOT EXISTS public.shops (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    shop_name text NOT NULL,
    description text,
    category text,
    owner_id uuid NOT NULL REFERENCES auth.users(id),
    latitude double precision,
    longitude double precision
);

-- 4. Create the products table if it doesn't exist.
CREATE TABLE IF NOT EXISTS public.products (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    name text NOT NULL,
    description text,
    price numeric NOT NULL,
    category text,
    shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
    image_url text
);

-- 5. Create the function to handle new user profile creation.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, role)
  VALUES (new.id, (new.raw_user_meta_data->>'role')::public.user_role);
  return new;
END;
$$;

-- 6. Create the trigger to call the function when a new user signs up in auth.
-- This trigger will only be created if it doesn't already exist.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_trigger
        WHERE tgname = 'on_auth_user_created'
    ) THEN
        CREATE TRIGGER on_auth_user_created
        AFTER INSERT ON auth.users
        FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
    END IF;
END
$$;


-- 7. Set up Row Level Security (RLS)

-- Enable RLS for all relevant tables if not already enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile." ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile." ON public.profiles;
DROP POLICY IF EXISTS "Shops are viewable by everyone." ON public.shops;
DROP POLICY IF EXISTS "Users can insert their own shop." ON public.shops;
DROP POLICY IF EXISTS "Users can update their own shop." ON public.shops;
DROP POLICY IF EXISTS "Users can delete their own shop." ON public.shops;
DROP POLICY IF EXISTS "Products are viewable by everyone." ON public.products;
DROP POLICY IF EXISTS "Users can insert products for their own shop." ON public.products;
DROP POLICY IF EXISTS "Users can update products for their own shop." ON public.products;
DROP POLICY IF EXISTS "Users can delete products for their own shop." ON public.products;

-- Create policies for the 'profiles' table
CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile." ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile." ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Create policies for the 'shops' table
CREATE POLICY "Shops are viewable by everyone." ON public.shops FOR SELECT USING (true);
CREATE POLICY "Users can insert their own shop." ON public.shops FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users can update their own shop." ON public.shops FOR UPDATE USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users can delete their own shop." ON public.shops FOR DELETE USING (auth.uid() = owner_id);

-- Create policies for the 'products' table
CREATE POLICY "Products are viewable by everyone." ON public.products FOR SELECT USING (true);
CREATE POLICY "Users can insert products for their own shop." ON public.products FOR INSERT WITH CHECK (
  auth.uid() = (SELECT owner_id FROM public.shops WHERE id = shop_id)
);
CREATE POLICY "Users can update products for their own shop." ON public.products FOR UPDATE USING (
  auth.uid() = (SELECT owner_id FROM public.shops WHERE id = shop_id)
);
CREATE POLICY "Users can delete products for their own shop." ON public.products FOR DELETE USING (
  auth.uid() = (SELECT owner_id FROM public.shops WHERE id = shop_id)
);


-- 8. Set up Storage
-- This part is also idempotent.

-- Create the 'uploads' bucket if it doesn't exist.
INSERT INTO storage.buckets (id, name, public)
SELECT 'uploads', 'uploads', false
WHERE NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'uploads'
);

-- Drop existing storage policies to avoid conflicts before creating new ones.
DROP POLICY IF EXISTS "Authenticated users can upload files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can view their own files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete their own files" ON storage.objects;

-- Create storage policies
CREATE POLICY "Authenticated users can upload files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'uploads');
CREATE POLICY "Authenticated users can view their own files" ON storage.objects FOR SELECT TO authenticated USING (auth.uid() = owner AND bucket_id = 'uploads');
CREATE POLICY "Authenticated users can delete their own files" ON storage.objects FOR DELETE TO authenticated USING (auth.uid() = owner AND bucket_id = 'uploads');
