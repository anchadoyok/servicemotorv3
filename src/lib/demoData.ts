import { addDays, subDays } from "date-fns";

import { getTemplateComponents } from "@/constants/componentTemplates";
import { getPricePerLiter } from "@/utils/fuel";
import { generateId } from "@/lib/utils";
import type { FuelLog, Motorcycle, OdometerRecord, Profile, ServiceComponent, ServiceLog } from "@/types/domain";

const demoUserId = "demo-user";
const today = new Date();

const motorcycleOneId = generateId();
const motorcycleTwoId = generateId();

const motorcycles: Motorcycle[] = [
  {
    id: motorcycleOneId,
    userId: demoUserId,
    nickname: "Beat Harian",
    plateNumber: "B 1234 KTA",
    engineNumber: "ENG-001-ABC",
    chassisNumber: "CHS-001-ABC",
    fuelType: "bensin",
    transmission: "matic",
    brand: "Honda",
    model: "Beat CBS",
    productionYear: 2022,
    photoUrl: "",
    createdAt: subDays(today, 220).toISOString(),
    updatedAt: subDays(today, 2).toISOString(),
  },
  {
    id: motorcycleTwoId,
    userId: demoUserId,
    nickname: "GESITS Kantor",
    plateNumber: "B 8891 EV",
    engineNumber: "EV-MOTOR-8891",
    chassisNumber: "EV-CHASSIS-8891",
    fuelType: "listrik",
    transmission: "single_speed",
    brand: "GESITS",
    model: "Raya",
    productionYear: 2024,
    photoUrl: "",
    createdAt: subDays(today, 120).toISOString(),
    updatedAt: subDays(today, 3).toISOString(),
  },
];

const serviceComponents: ServiceComponent[] = motorcycles.flatMap((motorcycle) =>
  getTemplateComponents(motorcycle.fuelType, motorcycle.transmission).map((template, index) => ({
    id: `${motorcycle.id}-component-${index + 1}`,
    userId: demoUserId,
    motorcycleId: motorcycle.id,
    name: template.name,
    kmInterval: template.defaultKmInterval,
    timeIntervalDays: template.defaultTimeIntervalDays,
    warningThreshold: template.warningThreshold,
    notes: template.notes,
    createdAt: motorcycle.createdAt,
    updatedAt: motorcycle.updatedAt,
  })),
);

const componentIdsByMotorcycleName = new Map<string, string>();
serviceComponents.forEach((component) => {
  componentIdsByMotorcycleName.set(`${component.motorcycleId}:${component.name}`, component.id);
});

const getComponentIds = (motorcycleId: string, names: string[]) =>
  names
    .map((name) => componentIdsByMotorcycleName.get(`${motorcycleId}:${name}`))
    .filter((value): value is string => Boolean(value));

const serviceLogs: ServiceLog[] = [
  {
    id: generateId(),
    userId: demoUserId,
    motorcycleId: motorcycleOneId,
    serviceDate: subDays(today, 45).toISOString(),
    odometer: 12850,
    serviceType: "Servis Rutin 12.800 km",
    workshop: "AHASS Tebet",
    cost: 285000,
    notes: "Ganti oli mesin, cek rem depan, dan bersihkan filter udara.",
    nextReminderDate: addDays(subDays(today, 45), 60).toISOString(),
    componentIds: getComponentIds(motorcycleOneId, [
      "Ganti oli mesin",
      "Cek/ganti kampas rem depan",
      "Bersihkan/ganti filter udara",
    ]),
    createdAt: subDays(today, 45).toISOString(),
    updatedAt: subDays(today, 45).toISOString(),
  },
  {
    id: generateId(),
    userId: demoUserId,
    motorcycleId: motorcycleOneId,
    serviceDate: subDays(today, 110).toISOString(),
    odometer: 10350,
    serviceType: "Ban dan CVT",
    workshop: "Bengkel Nusantara",
    cost: 620000,
    notes: "Ban belakang ganti dan servis CVT ringan.",
    nextReminderDate: null,
    componentIds: getComponentIds(motorcycleOneId, [
      "Cek/ganti ban belakang",
      "Servis CVT (belt, roller, kampas)",
    ]),
    createdAt: subDays(today, 110).toISOString(),
    updatedAt: subDays(today, 110).toISOString(),
  },
  {
    id: generateId(),
    userId: demoUserId,
    motorcycleId: motorcycleTwoId,
    serviceDate: subDays(today, 35).toISOString(),
    odometer: 3120,
    serviceType: "Inspection",
    workshop: "Authorized EV Service",
    cost: 150000,
    notes: "Battery health check and front brake inspection.",
    nextReminderDate: addDays(subDays(today, 35), 90).toISOString(),
    componentIds: getComponentIds(motorcycleTwoId, [
      "Battery Health Check",
      "Cek/ganti kampas rem depan",
    ]),
    createdAt: subDays(today, 35).toISOString(),
    updatedAt: subDays(today, 35).toISOString(),
  },
];

const odometerRecords: OdometerRecord[] = [
  {
    id: generateId(),
    userId: demoUserId,
    motorcycleId: motorcycleOneId,
    recordedAt: subDays(today, 150).toISOString(),
    odometer: 9050,
    notes: "Awal tracking",
    createdAt: subDays(today, 150).toISOString(),
    updatedAt: subDays(today, 150).toISOString(),
  },
  {
    id: generateId(),
    userId: demoUserId,
    motorcycleId: motorcycleOneId,
    recordedAt: subDays(today, 75).toISOString(),
    odometer: 11640,
    notes: "Cek bulanan",
    createdAt: subDays(today, 75).toISOString(),
    updatedAt: subDays(today, 75).toISOString(),
  },
  {
    id: generateId(),
    userId: demoUserId,
    motorcycleId: motorcycleOneId,
    recordedAt: subDays(today, 3).toISOString(),
    odometer: 13980,
    notes: "Sebelum hujan besar",
    createdAt: subDays(today, 3).toISOString(),
    updatedAt: subDays(today, 3).toISOString(),
  },
  {
    id: generateId(),
    userId: demoUserId,
    motorcycleId: motorcycleTwoId,
    recordedAt: subDays(today, 90).toISOString(),
    odometer: 1180,
    notes: "First office commute",
    createdAt: subDays(today, 90).toISOString(),
    updatedAt: subDays(today, 90).toISOString(),
  },
  {
    id: generateId(),
    userId: demoUserId,
    motorcycleId: motorcycleTwoId,
    recordedAt: subDays(today, 12).toISOString(),
    odometer: 3560,
    notes: "Battery charged overnight",
    createdAt: subDays(today, 12).toISOString(),
    updatedAt: subDays(today, 12).toISOString(),
  },
];

const createFuelLog = (
  dateOffset: number,
  odometerKm: number,
  liters: number,
  totalCost: number,
  fullTank: boolean,
  notes: string,
): FuelLog => {
  const date = subDays(today, dateOffset).toISOString();
  return {
    id: generateId(),
    userId: demoUserId,
    motorcycleId: motorcycleOneId,
    date,
    odometerKm,
    liters,
    totalCost,
    pricePerLiter: getPricePerLiter(liters, totalCost),
    fullTank,
    notes,
    createdAt: date,
    updatedAt: date,
  };
};

const fuelLogs: FuelLog[] = [
  createFuelLog(70, 11820, 4.1, 54000, true, "Isi penuh sebelum minggu kerja"),
  createFuelLog(63, 12090, 1.8, 24000, false, "Tambahan cepat sore hari"),
  createFuelLog(55, 12380, 3.7, 50000, true, "Isi penuh untuk full tank reference"),
  createFuelLog(40, 12810, 4.3, 59000, true, "Naik harga BBM minggu ini"),
  createFuelLog(20, 13360, 4.5, 63000, true, "Rute lebih jauh karena lembur"),
  createFuelLog(5, 13890, 4.2, 60000, true, "Refill akhir pekan"),
];

export const demoSeed = {
  profile: {
    id: demoUserId,
    isAnonymous: true,
    displayName: "Demo rider",
    createdAt: subDays(today, 240).toISOString(),
    updatedAt: today.toISOString(),
  } satisfies Profile,
  motorcycles,
  serviceComponents,
  serviceLogs,
  odometerRecords,
  fuelLogs,
};
