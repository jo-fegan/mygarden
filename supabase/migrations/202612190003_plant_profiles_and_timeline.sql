alter table public.garden_cells
  drop constraint if exists garden_cells_sun_level_check;
update public.garden_cells
set sun_level = 'full_shade'
where sun_level = 'no_sun';
alter table public.garden_cells
  add constraint garden_cells_sun_level_check
  check (sun_level in ('full_sun', 'partial_sun', 'full_shade', 'not_set'));

alter table public.plantings
  add column if not exists note text not null default '',
  add column if not exists forecast_sown_date date,
  add column if not exists actual_dates jsonb not null default '{}'::jsonb,
  add column if not exists sun_level_at_planting text;

alter table public.plantings
  drop constraint if exists plantings_vegetable_id_check,
  drop constraint if exists plantings_stage_check;
alter table public.plantings
  add constraint plantings_vegetable_id_check
  check (vegetable_id in (
    'tomato', 'large_tomato', 'cherry_tomato', 'capsicum', 'chilli',
    'eggplant', 'okra', 'cucumber', 'cucamelon', 'snake_bean', 'pumpkin',
    'watermelon', 'sweet_potato', 'sweet_corn', 'kangkong', 'amaranth',
    'lime', 'pawpaw', 'passionfruit', 'dragonfruit', 'onion'
  )),
  add constraint plantings_stage_check
  check (stage in ('seed', 'seedling', 'flowering', 'fruiting', 'harvest', 'dying')),
  add constraint plantings_actual_dates_object_check
  check (jsonb_typeof(actual_dates) = 'object');

create table public.planting_history (
  id uuid primary key default gen_random_uuid(),
  planting_id uuid not null,
  yard_id uuid not null references public.yards(id) on delete cascade,
  row_index integer not null,
  column_index integer not null,
  vegetable_id text not null,
  stage text not null,
  note text not null default '',
  forecast_sown_date date,
  actual_dates jsonb not null default '{}'::jsonb,
  archived_at timestamptz not null default now()
);

create index planting_history_yard_id_idx on public.planting_history(yard_id);
create index planting_history_planting_id_idx on public.planting_history(planting_id);

alter table public.planting_history enable row level security;
create policy "Owners can manage planting history in their yards"
on public.planting_history for all to authenticated
using (exists (
  select 1 from public.yards y
  where y.id = yard_id and y.owner_id = (select auth.uid())
))
with check (exists (
  select 1 from public.yards y
  where y.id = yard_id and y.owner_id = (select auth.uid())
));
grant select, insert, update, delete on public.planting_history to authenticated;

create function public.archive_removed_planting()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if pg_trigger_depth() > 1 then
    return old;
  end if;
  insert into public.planting_history (
    planting_id, yard_id, row_index, column_index, vegetable_id, stage,
    note, forecast_sown_date, actual_dates
  ) values (
    old.id, old.yard_id, old.row_index, old.column_index, old.vegetable_id,
    old.stage, old.note, old.forecast_sown_date, old.actual_dates
  );
  return old;
end;
$$;

create trigger plantings_archive_before_delete
before delete on public.plantings
for each row execute function public.archive_removed_planting();

create or replace function public.save_yard_layout(
  p_yard_id uuid,
  p_cells jsonb,
  p_beds jsonb,
  p_plantings jsonb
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
  v_plant_count integer;
  v_unique_plant_ids integer;
  v_unique_plant_cells integer;
begin
  select grid_rows, grid_columns into v_rows, v_columns
  from public.yards where id = p_yard_id;
  if not found then raise exception 'Yard not found or access denied'; end if;
  if jsonb_typeof(p_cells) is distinct from 'array'
     or jsonb_typeof(p_beds) is distinct from 'array'
     or jsonb_typeof(p_plantings) is distinct from 'array' then
    raise exception 'Cells, beds, and plantings must be JSON arrays';
  end if;

  select count(*), count(distinct (cell.row_index, cell.column_index))
  into v_cell_count, v_unique_count
  from jsonb_to_recordset(p_cells) as cell(
    row_index integer, column_index integer, zone_type text, sun_level text
  );
  if v_cell_count <> v_rows * v_columns or v_unique_count <> v_cell_count then
    raise exception 'The layout must contain each grid cell exactly once';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_cells) as cell(
      row_index integer, column_index integer, zone_type text, sun_level text
    )
    where cell.row_index is null or cell.column_index is null
       or cell.zone_type is null or cell.sun_level is null
       or cell.row_index < 0 or cell.row_index >= v_rows
       or cell.column_index < 0 or cell.column_index >= v_columns
       or cell.zone_type not in ('unassigned', 'garden_bed', 'lawn', 'path', 'edging')
       or cell.sun_level not in ('full_sun', 'partial_sun', 'full_shade', 'not_set')
  ) then
    raise exception 'Cell positions, zone types, or sun levels are invalid';
  end if;

  select count(*), count(distinct plant.id),
         count(distinct (plant.row_index, plant.column_index))
  into v_plant_count, v_unique_plant_ids, v_unique_plant_cells
  from jsonb_to_recordset(p_plantings) as plant(
    id uuid, row_index integer, column_index integer,
    vegetable_id text, stage text
  );
  if v_plant_count <> v_unique_plant_ids or v_plant_count <> v_unique_plant_cells then
    raise exception 'Plantings must have unique identifiers and cells';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_plantings) as plant(
      id uuid, row_index integer, column_index integer,
      vegetable_id text, stage text
    )
    where plant.id is null or plant.row_index is null or plant.column_index is null
       or plant.vegetable_id is null or plant.stage is null
       or plant.row_index < 0 or plant.row_index >= v_rows
       or plant.column_index < 0 or plant.column_index >= v_columns
       or plant.vegetable_id not in (
         'tomato', 'large_tomato', 'cherry_tomato', 'capsicum', 'chilli',
         'eggplant', 'okra', 'cucumber', 'cucamelon', 'snake_bean', 'pumpkin',
         'watermelon', 'sweet_potato', 'sweet_corn', 'kangkong', 'amaranth',
         'lime', 'pawpaw', 'passionfruit', 'dragonfruit', 'onion'
       )
       or plant.stage not in ('seed', 'seedling', 'flowering', 'fruiting', 'harvest', 'dying')
  ) then
    raise exception 'Planting positions, vegetables, or stages are invalid';
  end if;

  delete from public.garden_bed_cells where yard_id = p_yard_id;
  delete from public.garden_beds where yard_id = p_yard_id;

  insert into public.garden_cells (yard_id, row_index, column_index, zone_type, sun_level)
  select p_yard_id, cell.row_index, cell.column_index, cell.zone_type, cell.sun_level
  from jsonb_to_recordset(p_cells) as cell(
    row_index integer, column_index integer, zone_type text, sun_level text
  )
  on conflict (yard_id, row_index, column_index)
  do update set zone_type = excluded.zone_type, sun_level = excluded.sun_level;

  insert into public.garden_beds (id, yard_id, name)
  select bed.id, p_yard_id, btrim(bed.name)
  from jsonb_to_recordset(p_beds) as bed(id uuid, name text);

  insert into public.garden_bed_cells (yard_id, bed_id, row_index, column_index)
  select p_yard_id, bed.id, position.row_index, position.column_index
  from jsonb_array_elements(p_beds) as item(value)
  cross join lateral jsonb_to_record(item.value) as bed(id uuid)
  cross join lateral jsonb_to_recordset(item.value -> 'cells') as position(
    row_index integer, column_index integer
  )
  join public.garden_cells cell on cell.yard_id = p_yard_id
    and cell.row_index = position.row_index
    and cell.column_index = position.column_index
    and cell.zone_type = 'garden_bed';

  if exists (
    select 1 from public.garden_cells cell
    where cell.yard_id = p_yard_id and cell.zone_type = 'garden_bed'
      and not exists (
        select 1 from public.garden_bed_cells membership
        where membership.yard_id = p_yard_id
          and membership.row_index = cell.row_index
          and membership.column_index = cell.column_index
      )
  ) then
    raise exception 'Every garden-bed cell must belong to a bed';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_plantings) as plant(
      id uuid, row_index integer, column_index integer,
      vegetable_id text, stage text
    )
    join public.garden_cells cell on cell.yard_id = p_yard_id
      and cell.row_index = plant.row_index
      and cell.column_index = plant.column_index
    where cell.zone_type <> 'garden_bed'
      and not exists (
        select 1 from public.plantings existing
        where existing.id = plant.id and existing.yard_id = p_yard_id
          and existing.row_index = plant.row_index
          and existing.column_index = plant.column_index
      )
  ) then
    raise exception 'New plantings must be placed in a garden-bed cell';
  end if;

  delete from public.plantings existing
  where existing.yard_id = p_yard_id
    and not exists (
      select 1 from jsonb_to_recordset(p_plantings) as plant(id uuid)
      where plant.id = existing.id
    );

  insert into public.plantings (
    id, yard_id, row_index, column_index, vegetable_id, stage,
    note, forecast_sown_date, actual_dates, sun_level_at_planting
  )
  select plant.id, p_yard_id, plant.row_index, plant.column_index,
         plant.vegetable_id, plant.stage, coalesce(plant.note, ''),
         plant.forecast_sown_date, coalesce(plant.actual_dates, '{}'::jsonb),
         plant.sun_level_at_planting
  from jsonb_to_recordset(p_plantings) as plant(
    id uuid, row_index integer, column_index integer,
    vegetable_id text, stage text, note text, forecast_sown_date date,
    actual_dates jsonb, sun_level_at_planting text
  )
  on conflict (yard_id, row_index, column_index)
  do update set vegetable_id = excluded.vegetable_id,
                stage = excluded.stage,
                note = excluded.note,
                forecast_sown_date = excluded.forecast_sown_date,
                actual_dates = excluded.actual_dates,
                sun_level_at_planting = excluded.sun_level_at_planting;

  update public.yards set updated_at = now() where id = p_yard_id;
end;
$$;

grant execute on function public.save_yard_layout(uuid, jsonb, jsonb, jsonb) to authenticated;
