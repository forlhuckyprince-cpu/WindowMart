
create or replace function get_shops_with_avg_price()
returns table (
    id uuid,
    created_at timestamptz,
    shop_name text,
    description text,
    owner_id uuid,
    latitude double precision,
    longitude double precision,
    image_url text,
    category text,
    average_price double precision
)
language plpgsql
as $$
begin
  return query
  select
    s.id,
    s.created_at,
    s.shop_name,
    s.description,
    s.owner_id,
    s.latitude,
    s.longitude,
    s.image_url,
    s.category,
    coalesce(avg(p.price), 0) as average_price
  from
    shops s
  left join
    products p on s.id = p.shop_id
  group by
    s.id;
end;
$$;
