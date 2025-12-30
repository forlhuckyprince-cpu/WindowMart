-- Creates a trigger function that fires when a new user is created.
-- The function inserts a new row into the public.profiles table.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username, role)
  values (new.id, new.raw_user_meta_data->>'username', null);
  return new;
end;
$$;

-- Drop the trigger if it exists, then create it.
-- This ensures the trigger is always correctly configured.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
