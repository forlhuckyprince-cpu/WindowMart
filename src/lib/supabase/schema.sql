-- Create the 'profiles' table
create table if not exists
  public.profiles (
    id uuid not null,
    updated_at timestamp with time zone null,
    role public.user_role not null,
    constraint profiles_pkey primary key (id),
    constraint profiles_id_fkey foreign key (id) references auth.users (id) on delete cascade
  );

-- Create the 'shops' table
create table if not exists
  public.shops (
    id uuid not null default gen_random_uuid (),
    created_at timestamp with time zone not null default now(),
    shop_name text not null,
    description text null,
    category text null,
    owner_id uuid not null,
    latitude double precision null,
    longitude double precision null,
    constraint shops_pkey primary key (id),
    constraint shops_owner_id_fkey foreign key (owner_id) references auth.users (id) on delete cascade
  );

-- Create the 'products' table
create table if not exists
  public.products (
    id uuid not null default gen_random_uuid (),
    created_at timestamp with time zone not null default now(),
    name text not null,
    description text null,
    price double precision not null,
    category text null,
    image_url text null,
    shop_id uuid not null,
    constraint products_pkey primary key (id),
    constraint products_shop_id_fkey foreign key (shop_id) references public.shops (id) on delete cascade
  );

-- Function to handle new user signup and create a profile
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role)
  values (new.id, new.raw_user_meta_data->>'role');
  return new;
end;
$$;

-- Trigger to call the function after a new user is inserted into auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Create storage bucket for uploads
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', false)
on conflict (id) do nothing;

-- Policies for uploads bucket
-- Allow authenticated users to upload files
drop policy if exists "Allow authenticated uploads" on storage.objects;
create policy "Allow authenticated uploads"
on storage.objects for insert to authenticated with check ( bucket_id = 'uploads' );

-- Allow users to view their own uploaded files
drop policy if exists "Allow individual user access to their own files" on storage.objects;
create policy "Allow individual user access to their own files"
on storage.objects for select to authenticated using ( auth.uid() = owner );
