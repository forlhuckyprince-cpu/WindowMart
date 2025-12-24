-- This script is idempotent and can be run multiple times.

-- Create a table for public profiles
create table if not exists public.profiles (
  id uuid not null references auth.users on delete cascade,
  primary key (id),
  role public.user_role not null,
  updated_at timestamp with time zone
);

-- Set up Row Level Security (RLS)
-- See https://supabase.com/docs/guides/auth/row-level-security
alter table public.profiles enable row level security;

drop policy if exists "Public profiles are viewable by everyone." on public.profiles;
create policy "Public profiles are viewable by everyone."
  on public.profiles for select
  using ( true );

drop policy if exists "Users can insert their own profile." on public.profiles;
create policy "Users can insert their own profile."
  on public.profiles for insert
  with check ( auth.uid() = id );

drop policy if exists "Users can update own profile." on public.profiles;
create policy "Users can update own profile."
  on public.profiles for update
  using ( auth.uid() = id );

-- Create shops table
create table if not exists public.shops (
  id uuid not null primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  shop_name text not null,
  description text,
  category text,
  latitude double precision,
  longitude double precision,
  created_at timestamp with time zone not null default now()
);

alter table public.shops enable row level security;

drop policy if exists "Shops are viewable by everyone." on public.shops;
create policy "Shops are viewable by everyone."
  on public.shops for select
  using ( true );

drop policy if exists "Retailers and Wholesalers can insert their own shop." on public.shops;
create policy "Retailers and Wholesalers can insert their own shop."
  on public.shops for insert
  with check (
    auth.uid() = owner_id and
    (select role from public.profiles where id = auth.uid()) in ('retailer', 'wholesaler')
  );

drop policy if exists "Shop owners can update their own shop." on public.shops;
create policy "Shop owners can update their own shop."
  on public.shops for update
  using ( auth.uid() = owner_id );

drop policy if exists "Shop owners can delete their own shop." on public.shops;
create policy "Shop owners can delete their own shop."
  on public.shops for delete
  using ( auth.uid() = owner_id );


-- Create products table
create table if not exists public.products (
  id uuid not null primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  name text not null,
  description text,
  price numeric(10, 2) not null,
  category text,
  image_url text,
  created_at timestamp with time zone not null default now()
);

alter table public.products enable row level security;

drop policy if exists "Products are viewable by everyone." on public.products;
create policy "Products are viewable by everyone."
  on public.products for select
  using ( true );

drop policy if exists "Shop owners can insert products for their shop." on public.products;
create policy "Shop owners can insert products for their shop."
  on public.products for insert
  with check (
    shop_id in (select id from public.shops where owner_id = auth.uid())
  );

drop policy if exists "Shop owners can update their own products." on public.products;
create policy "Shop owners can update their own products."
  on public.products for update
  using (
    shop_id in (select id from public.shops where owner_id = auth.uid())
  );

drop policy if exists "Shop owners can delete their own products." on public.products;
create policy "Shop owners can delete their own products."
  on public.products for delete
  using (
    shop_id in (select id from public.shops where owner_id = auth.uid())
  );


-- This trigger automatically creates a profile for new users.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, role)
  values (new.id, (new.raw_user_meta_data->>'role')::public.user_role);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Set up Storage!
-- Create a bucket for uploads
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
select 'uploads', 'uploads', false, 10485760, array['image/jpeg', 'image/png', 'image/gif']
where not exists (
  select 1 from storage.buckets where id = 'uploads'
);

-- Set up security policies for the 'uploads' bucket
drop policy if exists "Allow select for authenticated users" on storage.objects;
create policy "Allow select for authenticated users"
  on storage.objects for select
  to authenticated
  using ( bucket_id = 'uploads' );

drop policy if exists "Allow insert for authenticated users" on storage.objects;
create policy "Allow insert for authenticated users"
  on storage.objects for insert
  to authenticated
  with check ( bucket_id = 'uploads' and auth.uid() = owner );

drop policy if exists "Allow update for owners" on storage.objects;
create policy "Allow update for owners"
  on storage.objects for update
  to authenticated
  using ( auth.uid() = owner and bucket_id = 'uploads' );

drop policy if exists "Allow delete for owners" on storage.objects;
create policy "Allow delete for owners"
  on storage.objects for delete
  to authenticated
  using ( auth.uid() = owner and bucket_id = 'uploads' );
