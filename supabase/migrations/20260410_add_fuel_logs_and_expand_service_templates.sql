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

create index if not exists fuel_logs_motorcycle_id_idx on public.fuel_logs(motorcycle_id, date desc);
create index if not exists fuel_logs_user_id_idx on public.fuel_logs(user_id, date desc);

drop trigger if exists fuel_logs_set_updated_at on public.fuel_logs;
create trigger fuel_logs_set_updated_at
before update on public.fuel_logs
for each row execute procedure public.set_updated_at();

alter table public.fuel_logs enable row level security;

drop policy if exists "Fuel logs are managed by owner" on public.fuel_logs;
create policy "Fuel logs are managed by owner"
on public.fuel_logs
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

delete from public.service_component_templates
where (profile, name) in (
  ('bensin_matic', 'Oli Mesin'::text),
  ('bensin_matic', 'Oli Gardan'::text),
  ('bensin_matic', 'CVT / Roller'::text),
  ('bensin_matic', 'Kampas Rem'::text),
  ('bensin_matic', 'Ban'::text),
  ('bensin_matic', 'Aki'::text),
  ('bensin_matic', 'Filter Udara'::text),
  ('bensin_matic', 'Busi'::text),
  ('bensin_manual', 'Oli Mesin'::text),
  ('bensin_manual', 'Rantai dan Gear'::text),
  ('bensin_manual', 'Kampas Rem'::text),
  ('bensin_manual', 'Ban'::text),
  ('bensin_manual', 'Aki'::text),
  ('bensin_manual', 'Filter Udara'::text),
  ('bensin_manual', 'Busi'::text),
  ('listrik', 'Brake Pads'::text),
  ('listrik', 'Tires'::text)
);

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
  motorcycles.user_id,
  motorcycles.id,
  templates.name,
  templates.default_km_interval,
  templates.default_time_interval_days,
  templates.warning_threshold,
  templates.notes
from public.motorcycles
join public.service_component_templates as templates
  on templates.profile = public.motorcycle_profile_key(motorcycles.fuel_type, motorcycles.transmission)
left join public.service_components as components
  on components.motorcycle_id = motorcycles.id
 and components.name = templates.name
where components.id is null;
