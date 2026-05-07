import type {
  FuelLog,
  FuelLogFormValues,
  Motorcycle,
  MotorcycleFormValues,
  OdometerFormValues,
  OdometerRecord,
  Profile,
  ServiceComponent,
  ServiceLog,
  ServiceLogFormValues,
} from "@/types/domain";

export interface AppDataSnapshot {
  profile: Profile;
  motorcycles: Motorcycle[];
  serviceComponents: ServiceComponent[];
  serviceLogs: ServiceLog[];
  odometerRecords: OdometerRecord[];
  fuelLogs: FuelLog[];
}

export interface Repository {
  ensureSession(): Promise<Profile>;
  getSnapshot(userId: string): Promise<AppDataSnapshot>;
  createMotorcycle(userId: string, values: MotorcycleFormValues): Promise<Motorcycle>;
  updateMotorcycle(id: string, values: MotorcycleFormValues): Promise<Motorcycle>;
  deleteMotorcycle(id: string): Promise<void>;
  updateServiceComponent(component: ServiceComponent): Promise<ServiceComponent>;
  createServiceLog(userId: string, motorcycleId: string, values: ServiceLogFormValues): Promise<ServiceLog>;
  updateServiceLog(id: string, values: ServiceLogFormValues): Promise<ServiceLog>;
  deleteServiceLog(id: string): Promise<void>;
  createOdometerRecord(userId: string, motorcycleId: string, values: OdometerFormValues): Promise<OdometerRecord>;
  updateOdometerRecord(id: string, values: OdometerFormValues): Promise<OdometerRecord>;
  deleteOdometerRecord(id: string): Promise<void>;
  createFuelLog(userId: string, motorcycleId: string, values: FuelLogFormValues): Promise<FuelLog>;
  updateFuelLog(id: string, values: FuelLogFormValues): Promise<FuelLog>;
  deleteFuelLog(id: string): Promise<void>;
}

export const OWNER_ID = "2de38b1d-5edb-4c3e-9762-00f7a7e9f5d6";

export const OWNER_PROFILE: Profile = {
  id: OWNER_ID,
  isAnonymous: false,
  displayName: "Owner",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
