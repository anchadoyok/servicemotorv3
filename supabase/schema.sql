create extension if not exists "pgcrypto";

create type public.fuel_type as enum ('bensin', 'listrik');
create type public.transmission_type as enum ('matic', 'manual', 'automatic', 'single_speed');
create type public.maintenance_profile as enum ('bensin_matic', 'bensin_manual', 'listrik');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  is_anonymous boolean not null default true,
  display_name text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.service_component_templates (
  id uuid primary key default gen_random_uuid(),
  profile maintenance_profile not null,
  name text not null,
  default_km_interval integer not null check (default_km_interval >= 0),
  default_time_interval_days integer not null check (default_time_interval_days >= 0),
  warning_threshold integer not null default 300 check (warning_threshold >= 0),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  unique (profile, name)
);

create table if not exists public.motorcycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  nickname text not null,
  plate_number text not null,
  engine_number text not null,
  chassis_number text not null,
  fuel_type public.fuel_type not null,
  transmission public.transmission_type not null,
  brand text,
  model text,
  production_year integer check (production_year between 1980 and 2100),
  photo_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.service_components (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  motorcycle_id uuid not null references public.motorcycles(id) on delete cascade,
  name text not null,
  km_interval integer not null check (km_interval >= 0),
  time_interval_days integer not null check (time_interval_days >= 0),
  warning_threshold integer not null default 300 check (warning_threshold >= 0),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (motorcycle_id, name)
);

create table if not exists public.service_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  motorcycle_id uuid not null references public.motorcycles(id) on delete cascade,
  service_date date not null,
  odometer integer not null check (odometer >= 0),
  service_type text not null,
  workshop text not null,
  cost numeric(12, 2) not null default 0,
  notes text,
  next_reminder_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.service_log_components (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  service_log_id uuid not null references public.service_logs(id) on delete cascade,
  service_component_id uuid not null references public.service_components(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (service_log_id, service_component_id)
);

create table if not exists public.odometer_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  motorcycle_id uuid not null references public.motorcycles(id) on delete cascade,
  recorded_at date not null,
  odometer integer not null check (odometer >= 0),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (motorcycle_id, recorded_at, odometer)
);

create table if not exists public.fuel_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  motorcycle_id uuid not null references public.motorcycles(id) on delete cascade,
  date date not null,
  odometer_km integer not null check (odometer_km >= 0),
  liters numeric(10, 2) not null check (liters > 0),
  total_cost numeric(12, 2) not null default 0 check (total_cost >= 0),
  price_per_liter numeric(12, 2) not null default 0 check (price_per_liter >= 0),
  full_tank boolean not null default false,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists motorcycles_user_id_idx on public.motorcycles(user_id, created_at desc);
create index if not exists service_components_motorcycle_id_idx on public.service_components(motorcycle_id);
create index if not exists service_logs_motorcycle_id_idx on public.service_logs(motorcycle_id, service_date desc);
create index if not exists service_logs_user_id_idx on public.service_logs(user_id, service_date desc);
create index if not exists service_log_components_service_log_id_idx on public.service_log_components(service_log_id);
create index if not exists odometer_records_motorcycle_id_idx on public.odometer_records(motorcycle_id, recorded_at desc);
create index if not exists fuel_logs_motorcycle_id_idx on public.fuel_logs(motorcycle_id, date desc);
create index if not exists fuel_logs_user_id_idx on public.fuel_logs(user_id, date desc);

create or replace function public.motorcycle_profile_key(
  p_fuel_type public.fuel_type,
  p_transmission public.transmission_type
)
returns public.maintenance_profile
language plpgsql
immutable
as $$
begin
  if p_fuel_type = 'listrik' then
    return 'listrik';
  elsif p_transmission = 'matic' then
    return 'bensin_matic';
  else
    return 'bensin_manual';
  end if;
end;
$$;

create or replace function public.create_default_service_components_for_motorcycle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_profile public.maintenance_profile;
begin
  target_profile := public.motorcycle_profile_key(new.fuel_type, new.transmission);

  insert into public.service_components (
    user_id,
    motorcycle_id,
    name,
    km_interval,
    time_interval_days,
    warning_threshold,
    notes
  )
  select
    new.user_id,
    new.id,
    template.name,
    template.default_km_interval,
    template.default_time_interval_days,
    template.warning_threshold,
    template.notes
  from public.service_component_templates as template
  where template.profile = target_profile;

  return new;
end;
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, is_anonymous, display_name)
  values (
    new.id,
    coalesce((new.raw_app_meta_data ->> 'provider') = 'anonymous', true),
    coalesce(new.raw_user_meta_data ->> 'display_name', 'Anonymous rider')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

drop trigger if exists motorcycles_seed_components on public.motorcycles;
create trigger motorcycles_seed_components
after insert on public.motorcycles
for each row execute procedure public.create_default_service_components_for_motorcycle();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute procedure public.set_updated_at();

drop trigger if exists motorcycles_set_updated_at on public.motorcycles;
create trigger motorcycles_set_updated_at
before update on public.motorcycles
for each row execute procedure public.set_updated_at();

drop trigger if exists service_components_set_updated_at on public.service_components;
create trigger service_components_set_updated_at
before update on public.service_components
for each row execute procedure public.set_updated_at();

drop trigger if exists service_logs_set_updated_at on public.service_logs;
create trigger service_logs_set_updated_at
before update on public.service_logs
for each row execute procedure public.set_updated_at();

drop trigger if exists odometer_records_set_updated_at on public.odometer_records;
create trigger odometer_records_set_updated_at
before update on public.odometer_records
for each row execute procedure public.set_updated_at();

drop trigger if exists fuel_logs_set_updated_at on public.fuel_logs;
create trigger fuel_logs_set_updated_at
before update on public.fuel_logs
for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.motorcycles enable row level security;
alter table public.service_components enable row level security;
alter table public.service_logs enable row level security;
alter table public.service_log_components enable row level security;
alter table public.odometer_records enable row level security;
alter table public.fuel_logs enable row level security;

create policy "Profiles are visible to owner"
on public.profiles
for select
using (auth.uid() = id);

create policy "Profiles can be updated by owner"
on public.profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Motorcycles are managed by owner"
on public.motorcycles
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Service components are managed by owner"
on public.service_components
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Service logs are managed by owner"
on public.service_logs
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Service log component links are managed by owner"
on public.service_log_components
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Odometer records are managed by owner"
on public.odometer_records
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Fuel logs are managed by owner"
on public.fuel_logs
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

insert into public.service_component_templates (
  profile,
  name,
  default_km_interval,
  default_time_interval_days,
  warning_threshold,
  notes
)
values
  ('bensin_matic', 'Ganti oli mesin', 2500, 60, 300, 'Servis paling rutin untuk pemakaian harian dan kemacetan padat.'),
  ('bensin_matic', 'Ganti oli gardan', 8000, 180, 500, 'Khusus motor matic, cek lebih cepat bila sering bawa beban.'),
  ('bensin_matic', 'Servis CVT (belt, roller, kampas)', 12000, 240, 1000, 'Bersihkan rumah CVT dan cek kampas kopling berkala.'),
  ('bensin_matic', 'Ganti roller CVT', 12000, 240, 1000, 'Ganti saat getaran atau akselerasi mulai terasa berat.'),
  ('bensin_matic', 'Ganti V-belt CVT', 20000, 365, 1500, 'Jangan menunggu belt retak atau putus di jalan.'),
  ('bensin_matic', 'Bersihkan ruang bakar', 12000, 365, 1000, 'Membantu menjaga efisiensi pembakaran dan respons mesin.'),
  ('bensin_matic', 'Bersihkan throttle body / injektor', 10000, 180, 800, 'Penting untuk motor injeksi yang sering dipakai stop-and-go.'),
  ('bensin_matic', 'Bersihkan/ganti filter udara', 10000, 180, 700, 'Periksa lebih cepat jika rute berdebu.'),
  ('bensin_matic', 'Cek sistem kelistrikan', 12000, 180, 800, 'Periksa lampu, starter, pengisian, dan konektor utama.'),
  ('bensin_matic', 'Cek/ganti aki', 18000, 540, 1500, 'Pantau starter lemah dan tegangan aki.'),
  ('bensin_matic', 'Cek/ganti ban depan', 14000, 365, 1200, 'Pantau keausan, retak, dan tekanan ban depan.'),
  ('bensin_matic', 'Cek/ganti ban belakang', 12000, 300, 1000, 'Ban belakang biasanya lebih cepat aus pada motor harian.'),
  ('bensin_matic', 'Cek/ganti busi', 8000, 240, 500, 'Cek kerak dan celah elektroda secara berkala.'),
  ('bensin_matic', 'Cek/ganti kampas rem depan', 8000, 180, 500, 'Pastikan ketebalan kampas dan kondisi cakram aman.'),
  ('bensin_matic', 'Cek/ganti kampas rem belakang', 8000, 180, 500, 'Periksa rem belakang rutin terutama untuk rute macet.'),
  ('bensin_matic', 'Cek/ganti minyak rem', 12000, 365, 1000, 'Ganti bila warna cairan gelap atau rasa tuas berubah.'),
  ('bensin_matic', 'Setel klep', 12000, 365, 1000, 'Lakukan jika suara mesin kasar atau langsam tidak stabil.'),
  ('bensin_manual', 'Ganti oli mesin', 2500, 60, 300, 'Interval aman untuk komuter dengan intensitas harian tinggi.'),
  ('bensin_manual', 'Rantai dan gear', 12000, 240, 1000, 'Lumasi berkala dan cek keausan gear set.'),
  ('bensin_manual', 'Bersihkan ruang bakar', 12000, 365, 1000, 'Membantu menjaga performa pembakaran.'),
  ('bensin_manual', 'Bersihkan throttle body / injektor', 10000, 180, 800, 'Khusus motor injeksi untuk menjaga suplai bahan bakar tetap stabil.'),
  ('bensin_manual', 'Bersihkan/ganti filter udara', 10000, 180, 700, 'Lebih cepat bila jalur komuter berdebu.'),
  ('bensin_manual', 'Cek sistem kelistrikan', 12000, 180, 800, 'Periksa lampu, pengisian aki, dan konektor utama.'),
  ('bensin_manual', 'Cek/ganti aki', 18000, 540, 1500, 'Pantau starter, klakson, dan tegangan aki.'),
  ('bensin_manual', 'Cek/ganti ban depan', 14000, 365, 1200, 'Utamakan keselamatan dan tekanan ban yang konsisten.'),
  ('bensin_manual', 'Cek/ganti ban belakang', 12000, 300, 1000, 'Ban belakang menerima beban akselerasi lebih besar.'),
  ('bensin_manual', 'Cek/ganti busi', 8000, 240, 500, 'Gunakan tipe busi sesuai rekomendasi pabrikan.'),
  ('bensin_manual', 'Cek/ganti kampas rem depan', 8000, 180, 500, 'Periksa bite dan ketebalan kampas.'),
  ('bensin_manual', 'Cek/ganti kampas rem belakang', 8000, 180, 500, 'Cek rem belakang secara berkala untuk pemakaian padat.'),
  ('bensin_manual', 'Cek/ganti minyak rem', 12000, 365, 1000, 'Jaga feel pengereman tetap konsisten.'),
  ('bensin_manual', 'Setel klep', 12000, 365, 1000, 'Lakukan jika idle kasar atau tenaga terasa turun.'),
  ('bensin_manual', 'Kopling', 15000, 365, 1000, 'Cek free play dan kampas bila tarikan berat.'),
  ('listrik', 'Cek sistem kelistrikan', 10000, 180, 800, 'Periksa kabel, soket, lampu, dan charging path.'),
  ('listrik', 'Cek/ganti aki', 12000, 365, 1000, 'Untuk aki pendukung 12V dan pemeriksaan tegangan.'),
  ('listrik', 'Cek/ganti ban depan', 14000, 365, 1200, 'Periksa keausan, tekanan, dan retak ban depan.'),
  ('listrik', 'Cek/ganti ban belakang', 12000, 300, 1000, 'Ban belakang lebih cepat aus pada torsi instan.'),
  ('listrik', 'Cek/ganti kampas rem depan', 8000, 180, 500, 'Periksa ketebalan dan performa pengereman depan.'),
  ('listrik', 'Cek/ganti kampas rem belakang', 8000, 180, 500, 'Periksa kampas rem belakang dan feel tuas/pedal.'),
  ('listrik', 'Cek/ganti minyak rem', 12000, 365, 1000, 'Ganti cairan rem bila performa menurun.'),
  ('listrik', 'Battery Health Check', 10000, 120, 1000, 'Review battery SOH, charging behavior, and connector condition.'),
  ('listrik', 'Motor / Controller Inspection', 12000, 180, 1000, 'Listen for noise and inspect controller cooling path.'),
  ('listrik', 'Suspension Check', 12000, 240, 1000, 'Look for leakage, bounce, and comfort degradation.'),
  ('listrik', 'Bearing Check', 15000, 365, 1000, 'Inspect wheel bearing play and smoothness.')
on conflict (profile, name) do update
set
  default_km_interval = excluded.default_km_interval,
  default_time_interval_days = excluded.default_time_interval_days,
  warning_threshold = excluded.warning_threshold,
  notes = excluded.notes;
