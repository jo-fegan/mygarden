create table public.garden_settings (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  weather_place text not null default '' check (char_length(weather_place) <= 120),
  updated_at timestamptz not null default now()
);

alter table public.garden_settings enable row level security;

create policy "Owners can manage their garden settings"
on public.garden_settings for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

grant select, insert, update, delete on public.garden_settings to authenticated;

create table public.plant_profile_overrides (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vegetable_id text not null,
  profile jsonb not null default '{}'::jsonb check (jsonb_typeof(profile) = 'object'),
  updated_at timestamptz not null default now(),
  primary key (owner_id, vegetable_id)
);

alter table public.plant_profile_overrides enable row level security;

create policy "Owners can manage their plant profile overrides"
on public.plant_profile_overrides for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

grant select, insert, update, delete on public.plant_profile_overrides to authenticated;

drop trigger if exists plantings_archive_before_delete on public.plantings;
