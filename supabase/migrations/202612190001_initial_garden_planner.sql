create extension if not exists pgcrypto;

create table public.yards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  grid_rows integer not null default 12 check (grid_rows between 1 and 40),
  grid_columns integer not null default 12 check (grid_columns between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.garden_beds (
  id uuid primary key default gen_random_uuid(),
  yard_id uuid not null references public.yards(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  sun_exposure text not null default 'unknown'
    check (sun_exposure in ('full_sun', 'part_sun', 'shade', 'unknown')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, yard_id)
);

create table public.garden_cells (
  yard_id uuid not null references public.yards(id) on delete cascade,
  row_index integer not null check (row_index >= 0),
  column_index integer not null check (column_index >= 0),
  zone_type text not null default 'unassigned'
    check (zone_type in ('unassigned', 'garden_bed', 'lawn', 'path', 'edging')),
  primary key (yard_id, row_index, column_index)
);

create table public.garden_bed_cells (
  yard_id uuid not null,
  bed_id uuid not null,
  row_index integer not null,
  column_index integer not null,
  primary key (yard_id, row_index, column_index),
  foreign key (yard_id, row_index, column_index)
    references public.garden_cells(yard_id, row_index, column_index) on delete cascade,
  foreign key (bed_id, yard_id)
    references public.garden_beds(id, yard_id) on delete cascade
);

create index yards_owner_id_idx on public.yards(owner_id);
create index garden_beds_yard_id_idx on public.garden_beds(yard_id);
create index garden_bed_cells_bed_id_idx on public.garden_bed_cells(bed_id);

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger yards_touch_updated_at
before update on public.yards
for each row execute function public.touch_updated_at();

create trigger garden_beds_touch_updated_at
before update on public.garden_beds
for each row execute function public.touch_updated_at();

create function public.check_garden_bed_cell_zone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.garden_cells c
    where c.yard_id = new.yard_id
      and c.row_index = new.row_index
      and c.column_index = new.column_index
      and c.zone_type = 'garden_bed'
  ) then
    raise exception 'Garden-bed membership must reference a garden-bed cell';
  end if;
  return new;
end;
$$;

create trigger garden_bed_cells_check_zone
before insert or update on public.garden_bed_cells
for each row execute function public.check_garden_bed_cell_zone();

alter table public.yards enable row level security;
alter table public.garden_beds enable row level security;
alter table public.garden_cells enable row level security;
alter table public.garden_bed_cells enable row level security;

create policy "Owners can manage their yards"
on public.yards for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

create policy "Owners can manage beds in their yards"
on public.garden_beds for all to authenticated
using (exists (
  select 1 from public.yards y
  where y.id = yard_id and y.owner_id = (select auth.uid())
))
with check (exists (
  select 1 from public.yards y
  where y.id = yard_id and y.owner_id = (select auth.uid())
));

create policy "Owners can manage cells in their yards"
on public.garden_cells for all to authenticated
using (exists (
  select 1 from public.yards y
  where y.id = yard_id and y.owner_id = (select auth.uid())
))
with check (exists (
  select 1 from public.yards y
  where y.id = yard_id and y.owner_id = (select auth.uid())
));

create policy "Owners can manage bed membership in their yards"
on public.garden_bed_cells for all to authenticated
using (exists (
  select 1 from public.yards y
  where y.id = yard_id and y.owner_id = (select auth.uid())
))
with check (exists (
  select 1 from public.yards y
  where y.id = yard_id and y.owner_id = (select auth.uid())
));

grant select, insert, update, delete on public.yards to authenticated;
grant select, insert, update, delete on public.garden_beds to authenticated;
grant select, insert, update, delete on public.garden_cells to authenticated;
grant select, insert, update, delete on public.garden_bed_cells to authenticated;

create function public.save_yard_layout(
  p_yard_id uuid,
  p_cells jsonb,
  p_beds jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_rows integer;
  v_columns integer;
  v_cell_count integer;
  v_unique_count integer;
begin
  select grid_rows, grid_columns
  into v_rows, v_columns
  from public.yards
  where id = p_yard_id;

  if not found then
    raise exception 'Yard not found or access denied';
  end if;
  if jsonb_typeof(p_cells) <> 'array' or jsonb_typeof(p_beds) <> 'array' then
    raise exception 'Cells and beds must be JSON arrays';
  end if;

  select count(*), count(distinct (cell.row_index, cell.column_index))
  into v_cell_count, v_unique_count
  from jsonb_to_recordset(p_cells) as cell(
    row_index integer,
    column_index integer,
    zone_type text
  );

  if v_cell_count <> v_rows * v_columns or v_unique_count <> v_cell_count then
    raise exception 'The layout must contain each grid cell exactly once';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_cells) as cell(
      row_index integer,
      column_index integer,
      zone_type text
    )
    where cell.row_index < 0 or cell.row_index >= v_rows
       or cell.column_index < 0 or cell.column_index >= v_columns
       or cell.zone_type not in ('unassigned', 'garden_bed', 'lawn', 'path', 'edging')
  ) then
    raise exception 'Cell positions or zone types are invalid';
  end if;

  delete from public.garden_bed_cells where yard_id = p_yard_id;
  delete from public.garden_beds where yard_id = p_yard_id;

  insert into public.garden_cells (yard_id, row_index, column_index, zone_type)
  select p_yard_id, cell.row_index, cell.column_index, cell.zone_type
  from jsonb_to_recordset(p_cells) as cell(
    row_index integer,
    column_index integer,
    zone_type text
  )
  on conflict (yard_id, row_index, column_index)
  do update set zone_type = excluded.zone_type;

  insert into public.garden_beds (id, yard_id, name, sun_exposure)
  select bed.id, p_yard_id, btrim(bed.name), bed.sun_exposure
  from jsonb_to_recordset(p_beds) as bed(
    id uuid,
    name text,
    sun_exposure text
  );

  insert into public.garden_bed_cells (yard_id, bed_id, row_index, column_index)
  select p_yard_id, bed.id, position.row_index, position.column_index
  from jsonb_array_elements(p_beds) as item(value)
  cross join lateral jsonb_to_record(item.value) as bed(id uuid)
  cross join lateral jsonb_to_recordset(item.value -> 'cells') as position(
    row_index integer,
    column_index integer
  )
  join public.garden_cells cell
    on cell.yard_id = p_yard_id
   and cell.row_index = position.row_index
   and cell.column_index = position.column_index
   and cell.zone_type = 'garden_bed';

  if exists (
    select 1
    from public.garden_cells cell
    where cell.yard_id = p_yard_id
      and cell.zone_type = 'garden_bed'
      and not exists (
        select 1 from public.garden_bed_cells membership
        where membership.yard_id = p_yard_id
          and membership.row_index = cell.row_index
          and membership.column_index = cell.column_index
      )
  ) then
    raise exception 'Every garden-bed cell must belong to a bed';
  end if;

  update public.yards set updated_at = now() where id = p_yard_id;
end;
$$;

grant execute on function public.save_yard_layout(uuid, jsonb, jsonb) to authenticated;
