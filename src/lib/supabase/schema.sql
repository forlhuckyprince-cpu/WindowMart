-- Create a table for public profiles
create table profiles (
  id uuid not null references auth.users on delete cascade,
  updated_at timestamp with time zone,
  role user_role not null,
  primary key (id)
);

-- Set up Row Level Security (RLS)
-- See https://supabase.com/docs/guides/auth/row-level-security
alter table profiles
  enable row level security;

create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);

create policy "Users can insert their own profile." on profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile." on profiles
  for update using (auth.uid() = id);

-- This trigger automatically creates a profile for new users.
-- See https://supabase.com/docs/guides/auth/managing-user-data#using-triggers for more details.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, role)
  values (new.id, new.raw_user_meta_data->>'role');
  return new;
end;
$$ language plpgsql security definer;

-- Drop the trigger if it exists, then create it.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Create shops table
create table shops (
    id uuid primary key default gen_random_uuid(),
    created_at timestamp with time zone not null default now(),
    shop_name text not null,
    description text,
    category text,
    owner_id uuid not null references auth.users(id),
    latitude double precision,
    longitude double precision
);

-- Enable RLS for shops
alter table shops enable row level security;

-- Policies for shops
create policy "Shops are viewable by everyone." on shops
  for select using (true);

create policy "Owners can insert their own shop." on shops
  for insert with check (auth.uid() = owner_id);

create policy "Owners can update their own shop." on shops
  for update using (auth.uid() = owner_id);

create policy "Owners can delete their own shop." on shops
  for delete using (auth.uid() = owner_id);


-- Create products table
create table products (
    id uuid primary key default gen_random_uuid(),
    created_at timestamp with time zone not null default now(),
    name text not null,
    description text,
    price numeric not null,
    category text,
    image_url text,
    shop_id uuid not null references shops(id) on delete cascade
);

-- Enable RLS for products
alter table products enable row level security;

-- Policies for products
create policy "Products are viewable by everyone." on products
    for select using (true);

create policy "Shop owners can insert products for their own shop." on products
    for insert with check (
        auth.uid() = (select owner_id from shops where id = shop_id)
    );

create policy "Shop owners can update products in their own shop." on products
    for update using (
        auth.uid() = (select owner_id from shops where id = shop_id)
    );

create policy "Shop owners can delete products from their own shop." on products
    for delete using (
        auth.uid() = (select owner_id from shops where id = shop_id)
    );

-- Set up Storage!
insert into storage.buckets (id, name, public)
  values ('uploads', 'uploads', false);

-- Create policies for 'uploads' bucket
create policy "Authenticated users can upload files." on storage.objects
  for insert to authenticated with check (bucket_id = 'uploads');

create policy "Users can view their own files." on storage.objects
  for select to authenticated using (auth.uid() = owner);

create policy "Users can update their own files." on storage.objects
  for update to authenticated using (auth.uid() = owner);

create policy "Users can delete their own files." on storage.objects
  for delete to authenticated using (auth.uid() = owner);
