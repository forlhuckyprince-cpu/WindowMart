--  Push your database schema to Supabase.
--  1. In the Supabase project, go to the SQL Editor.
--  2. Paste the content of this file.
--  3. Click "Run".

-- Create the user_role type
create type public.user_role as enum ('consumer', 'retailer', 'wholesaler');

-- Create the profiles table
create table public.profiles (
  id uuid not null primary key,
  updated_at timestamp with time zone,
  role public.user_role not null,
  constraint profiles_id_fkey foreign key (id) references auth.users (id) on delete cascade
);

-- Set up Row Level Security for profiles
alter table public.profiles enable row level security;
create policy "Public profiles are viewable by everyone." on public.profiles for select using (true);
create policy "Users can insert their own profile." on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update their own profile." on public.profiles for update using (auth.uid() = id);

-- Create the shops table
create table public.shops (
    id uuid not null primary key default gen_random_uuid(),
    owner_id uuid not null,
    shop_name text not null,
    description text,
    category text,
    latitude double precision,
    longitude double precision,
    created_at timestamp with time zone not null default now(),
    constraint shops_owner_id_fkey foreign key (owner_id) references auth.users (id) on delete cascade
);

-- Set up Row Level Security for shops
alter table public.shops enable row level security;
create policy "Shops are viewable by everyone." on public.shops for select using (true);
create policy "Owners can insert their own shop." on public.shops for insert with check (auth.uid() = owner_id);
create policy "Owners can update their own shop." on public.shops for update using (auth.uid() = owner_id);
create policy "Owners can delete their own shop." on public.shops for delete using (auth.uid() = owner_id);

-- Create the products table
create table public.products (
    id uuid not null primary key default gen_random_uuid(),
    shop_id uuid not null,
    name text not null,
    description text,
    price numeric not null,
    image_url text,
    category text,
    created_at timestamp with time zone not null default now(),
    constraint products_shop_id_fkey foreign key (shop_id) references public.shops (id) on delete cascade
);

-- Set up Row Level Security for products
alter table public.products enable row level security;
create policy "Products are viewable by everyone." on public.products for select using (true);
create policy "Owners can add products to their own shop." on public.products for insert with check (
  exists (
    select 1
    from public.shops
    where shops.id = products.shop_id and shops.owner_id = auth.uid()
  )
);
create policy "Owners can update products in their own shop." on public.products for update using (
  exists (
    select 1
    from public.shops
    where shops.id = products.shop_id and shops.owner_id = auth.uid()
  )
);
create policy "Owners can delete products from their own shop." on public.products for delete using (
  exists (
    select 1
    from public.shops
    where shops.id = products.shop_id and shops.owner_id = auth.uid()
  )
);
