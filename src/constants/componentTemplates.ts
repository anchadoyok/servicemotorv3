import type { ComponentTemplate, FuelType, MaintenanceProfile, TransmissionType } from "@/types/domain";

export const componentTemplates: ComponentTemplate[] = [
  { profile: "bensin_matic", name: "Ganti oli mesin", defaultKmInterval: 2000, defaultTimeIntervalDays: 60, warningThreshold: 250, notes: "Percepat interval bila rute macet dan stop-and-go berat." },
  { profile: "bensin_matic", name: "Ganti oli gardan", defaultKmInterval: 6000, defaultTimeIntervalDays: 180, warningThreshold: 500, notes: "Cek juga suara gardan dan kebocoran." },
  { profile: "bensin_matic", name: "Servis CVT (belt, roller, kampas)", defaultKmInterval: 10000, defaultTimeIntervalDays: 240, warningThreshold: 800, notes: "Bersihkan rumah CVT, kampas ganda, dan cek belt." },
  { profile: "bensin_matic", name: "Ganti roller CVT", defaultKmInterval: 12000, defaultTimeIntervalDays: 300, warningThreshold: 1000, notes: "Pantau gejala getar dan akselerasi kasar." },
  { profile: "bensin_matic", name: "Ganti V-belt CVT", defaultKmInterval: 20000, defaultTimeIntervalDays: 540, warningThreshold: 1500, notes: "Segera ganti jika ada retak atau slip." },
  { profile: "bensin_matic", name: "Bersihkan ruang bakar", defaultKmInterval: 12000, defaultTimeIntervalDays: 240, warningThreshold: 1000, notes: "Membantu menjaga pembakaran tetap efisien." },
  { profile: "bensin_matic", name: "Bersihkan throttle body / injektor", defaultKmInterval: 10000, defaultTimeIntervalDays: 180, warningThreshold: 800, notes: "Utamakan bila langsam tidak stabil atau boros." },
  { profile: "bensin_matic", name: "Bersihkan/ganti filter udara", defaultKmInterval: 8000, defaultTimeIntervalDays: 120, warningThreshold: 700, notes: "Lebih cepat untuk area berdebu." },
  { profile: "bensin_matic", name: "Cek sistem kelistrikan", defaultKmInterval: 6000, defaultTimeIntervalDays: 180, warningThreshold: 500, notes: "Periksa lampu, starter, sekring, dan charging." },
  { profile: "bensin_matic", name: "Cek/ganti aki", defaultKmInterval: 18000, defaultTimeIntervalDays: 540, warningThreshold: 1500, notes: "Pantau starter lemah dan tegangan drop." },
  { profile: "bensin_matic", name: "Cek/ganti ban depan", defaultKmInterval: 15000, defaultTimeIntervalDays: 365, warningThreshold: 1200, notes: "Perhatikan aus tidak merata dan grip." },
  { profile: "bensin_matic", name: "Cek/ganti ban belakang", defaultKmInterval: 12000, defaultTimeIntervalDays: 300, warningThreshold: 1000, notes: "Ban belakang umumnya habis lebih cepat." },
  { profile: "bensin_matic", name: "Cek/ganti busi", defaultKmInterval: 8000, defaultTimeIntervalDays: 240, warningThreshold: 500, notes: "Cek kerak dan warna pembakaran." },
  { profile: "bensin_matic", name: "Cek/ganti kampas rem depan", defaultKmInterval: 8000, defaultTimeIntervalDays: 180, warningThreshold: 500, notes: "Periksa ketebalan pad dan cakram." },
  { profile: "bensin_matic", name: "Cek/ganti kampas rem belakang", defaultKmInterval: 8000, defaultTimeIntervalDays: 180, warningThreshold: 500, notes: "Pantau free play dan keausan." },
  { profile: "bensin_matic", name: "Cek/ganti minyak rem", defaultKmInterval: 12000, defaultTimeIntervalDays: 365, warningThreshold: 1000, notes: "Ganti bila warna menggelap atau terasa lembek." },
  { profile: "bensin_matic", name: "Setel klep", defaultKmInterval: 12000, defaultTimeIntervalDays: 365, warningThreshold: 1000, notes: "Diperlukan bila mesin kasar atau tarikan berat." },

  { profile: "bensin_manual", name: "Ganti oli mesin", defaultKmInterval: 2500, defaultTimeIntervalDays: 60, warningThreshold: 250, notes: "Sesuaikan untuk pemakaian berat dan lalu lintas padat." },
  { profile: "bensin_manual", name: "Rantai dan gear", defaultKmInterval: 12000, defaultTimeIntervalDays: 240, warningThreshold: 1000, notes: "Lumasi rantai di antara servis berkala." },
  { profile: "bensin_manual", name: "Kopling", defaultKmInterval: 15000, defaultTimeIntervalDays: 365, warningThreshold: 1000, notes: "Pantau selip kopling dan free play tuas." },
  { profile: "bensin_manual", name: "Bersihkan ruang bakar", defaultKmInterval: 12000, defaultTimeIntervalDays: 240, warningThreshold: 1000, notes: "Menjaga pembakaran tetap bersih." },
  { profile: "bensin_manual", name: "Bersihkan throttle body / injektor", defaultKmInterval: 10000, defaultTimeIntervalDays: 180, warningThreshold: 800, notes: "Berlaku untuk motor injeksi." },
  { profile: "bensin_manual", name: "Bersihkan/ganti filter udara", defaultKmInterval: 8000, defaultTimeIntervalDays: 120, warningThreshold: 700, notes: "Percepat bila sering lewat area berdebu." },
  { profile: "bensin_manual", name: "Cek sistem kelistrikan", defaultKmInterval: 6000, defaultTimeIntervalDays: 180, warningThreshold: 500, notes: "Periksa charging, lampu, dan starter." },
  { profile: "bensin_manual", name: "Cek/ganti aki", defaultKmInterval: 18000, defaultTimeIntervalDays: 540, warningThreshold: 1500, notes: "Pantau voltage dan starter." },
  { profile: "bensin_manual", name: "Cek/ganti ban depan", defaultKmInterval: 15000, defaultTimeIntervalDays: 365, warningThreshold: 1200, notes: "Perhatikan grip saat hujan." },
  { profile: "bensin_manual", name: "Cek/ganti ban belakang", defaultKmInterval: 12000, defaultTimeIntervalDays: 300, warningThreshold: 1000, notes: "Ban belakang cenderung aus lebih cepat." },
  { profile: "bensin_manual", name: "Cek/ganti busi", defaultKmInterval: 8000, defaultTimeIntervalDays: 240, warningThreshold: 500, notes: "Ganti bila pembakaran sudah lemah." },
  { profile: "bensin_manual", name: "Cek/ganti kampas rem depan", defaultKmInterval: 8000, defaultTimeIntervalDays: 180, warningThreshold: 500, notes: "Periksa ketebalan dan suara rem." },
  { profile: "bensin_manual", name: "Cek/ganti kampas rem belakang", defaultKmInterval: 8000, defaultTimeIntervalDays: 180, warningThreshold: 500, notes: "Cek juga setelan rem belakang." },
  { profile: "bensin_manual", name: "Cek/ganti minyak rem", defaultKmInterval: 12000, defaultTimeIntervalDays: 365, warningThreshold: 1000, notes: "Ganti sesuai warna dan feel rem." },
  { profile: "bensin_manual", name: "Setel klep", defaultKmInterval: 12000, defaultTimeIntervalDays: 365, warningThreshold: 1000, notes: "Pantau bunyi klep dan performa atas." },

  { profile: "listrik", name: "Cek sistem kelistrikan", defaultKmInterval: 6000, defaultTimeIntervalDays: 180, warningThreshold: 500, notes: "Cek konektor, lampu, sekring, dan wiring harness." },
  { profile: "listrik", name: "Cek/ganti aki", defaultKmInterval: 18000, defaultTimeIntervalDays: 540, warningThreshold: 1500, notes: "Untuk aki auxiliary 12V bila ada." },
  { profile: "listrik", name: "Cek/ganti ban depan", defaultKmInterval: 15000, defaultTimeIntervalDays: 365, warningThreshold: 1200, notes: "Periksa grip dan tekanan." },
  { profile: "listrik", name: "Cek/ganti ban belakang", defaultKmInterval: 12000, defaultTimeIntervalDays: 300, warningThreshold: 1000, notes: "Pantau keausan akibat torsi instan." },
  { profile: "listrik", name: "Cek/ganti kampas rem depan", defaultKmInterval: 8000, defaultTimeIntervalDays: 180, warningThreshold: 500, notes: "Pantau ketebalan dan feel tuas." },
  { profile: "listrik", name: "Cek/ganti kampas rem belakang", defaultKmInterval: 8000, defaultTimeIntervalDays: 180, warningThreshold: 500, notes: "Periksa setelan dan ketebalan kampas." },
  { profile: "listrik", name: "Cek/ganti minyak rem", defaultKmInterval: 12000, defaultTimeIntervalDays: 365, warningThreshold: 1000, notes: "Ganti bila sudah gelap atau lembek." },
  { profile: "listrik", name: "Battery Health Check", defaultKmInterval: 10000, defaultTimeIntervalDays: 120, warningThreshold: 1000, notes: "Review battery SOH, charging behavior, and connector condition." },
  { profile: "listrik", name: "Motor / Controller Inspection", defaultKmInterval: 12000, defaultTimeIntervalDays: 180, warningThreshold: 1000, notes: "Inspect noise, vibration, and controller cooling path." },
  { profile: "listrik", name: "Suspension Check", defaultKmInterval: 12000, defaultTimeIntervalDays: 240, warningThreshold: 1000, notes: "Check comfort, leaks, and rebound." },
  { profile: "listrik", name: "Bearing Check", defaultKmInterval: 15000, defaultTimeIntervalDays: 365, warningThreshold: 1000, notes: "Inspect wheel bearing smoothness." },
];

export const getMaintenanceProfile = (
  fuelType: FuelType,
  transmission: TransmissionType,
): MaintenanceProfile => {
  if (fuelType === "listrik") {
    return "listrik";
  }

  return transmission === "matic" ? "bensin_matic" : "bensin_manual";
};

export const getTemplateComponents = (
  fuelType: FuelType,
  transmission: TransmissionType,
): ComponentTemplate[] => {
  const profile = getMaintenanceProfile(fuelType, transmission);
  return componentTemplates.filter((template) => template.profile === profile);
};
