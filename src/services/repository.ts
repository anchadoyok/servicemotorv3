import { getTemplateComponents } from "@/constants/componentTemplates";
import { demoSeed } from "@/lib/demoData";
import { isFirebaseConfigured } from "@/lib/firebase";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { generateId } from "@/lib/utils";
import { firebaseRepository } from "@/services/firebaseRepository";
import { OWNER_PROFILE, type AppDataSnapshot, type Repository } from "@/services/repositoryTypes";
import { getPricePerLiter } from "@/utils/fuel";
import type {
  FuelLog,
  FuelLogFormValues,
  Motorcycle,
  MotorcycleFormValues,
  OdometerFormValues,
  OdometerRecord,
  ServiceComponent,
  ServiceLog,
  ServiceLogFormValues,
} from "@/types/domain";

type DataSource = "firebase" | "supabase" | "demo";

const requestedDataSource = import.meta.env.VITE_DATA_SOURCE as DataSource | undefined;

const storageKey = "motorcycle-tracker-demo-db";

const loadDemoSnapshot = (): AppDataSnapshot => {
  const raw = localStorage.getItem(storageKey);
  const seed = structuredClone(demoSeed);

  if (!raw) {
    localStorage.setItem(storageKey, JSON.stringify(seed));
    return seed;
  }

  const parsed = JSON.parse(raw) as Partial<AppDataSnapshot>;
  return {
    profile: parsed.profile ?? seed.profile,
    motorcycles: parsed.motorcycles ?? seed.motorcycles,
    serviceComponents: parsed.serviceComponents ?? seed.serviceComponents,
    serviceLogs: parsed.serviceLogs ?? seed.serviceLogs,
    odometerRecords: parsed.odometerRecords ?? seed.odometerRecords,
    fuelLogs: parsed.fuelLogs ?? seed.fuelLogs,
  };
};

const saveDemoSnapshot = (snapshot: AppDataSnapshot) => {
  localStorage.setItem(storageKey, JSON.stringify(snapshot));
};

const toCamelMotorcycle = (row: Record<string, unknown>): Motorcycle => ({
  id: String(row.id),
  userId: String(row.user_id),
  nickname: String(row.nickname),
  plateNumber: String(row.plate_number),
  engineNumber: String(row.engine_number),
  chassisNumber: String(row.chassis_number),
  fuelType: row.fuel_type as Motorcycle["fuelType"],
  transmission: row.transmission as Motorcycle["transmission"],
  brand: (row.brand as string | null) ?? null,
  model: (row.model as string | null) ?? null,
  productionYear: (row.production_year as number | null) ?? null,
  photoUrl: (row.photo_url as string | null) ?? null,
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at),
});

const toCamelComponent = (row: Record<string, unknown>): ServiceComponent => ({
  id: String(row.id),
  userId: String(row.user_id),
  motorcycleId: String(row.motorcycle_id),
  name: String(row.name),
  kmInterval: Number(row.km_interval),
  timeIntervalDays: Number(row.time_interval_days),
  warningThreshold: Number(row.warning_threshold),
  notes: (row.notes as string | null) ?? null,
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at),
});

const toCamelServiceLog = (
  row: Record<string, unknown>,
  componentIds: string[],
): ServiceLog => ({
  id: String(row.id),
  userId: String(row.user_id),
  motorcycleId: String(row.motorcycle_id),
  serviceDate: String(row.service_date),
  odometer: Number(row.odometer),
  serviceType: String(row.service_type),
  workshop: String(row.workshop),
  cost: Number(row.cost),
  notes: (row.notes as string | null) ?? null,
  nextReminderDate: (row.next_reminder_date as string | null) ?? null,
  componentIds,
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at),
});

const toCamelOdometer = (row: Record<string, unknown>): OdometerRecord => ({
  id: String(row.id),
  userId: String(row.user_id),
  motorcycleId: String(row.motorcycle_id),
  recordedAt: String(row.recorded_at),
  odometer: Number(row.odometer),
  notes: (row.notes as string | null) ?? null,
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at),
});

const toCamelFuelLog = (row: Record<string, unknown>): FuelLog => ({
  id: String(row.id),
  userId: String(row.user_id),
  motorcycleId: String(row.motorcycle_id),
  date: String(row.date),
  odometerKm: Number(row.odometer_km),
  liters: Number(row.liters),
  totalCost: Number(row.total_cost),
  pricePerLiter: Number(row.price_per_liter),
  fullTank: Boolean(row.full_tank),
  notes: (row.notes as string | null) ?? null,
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at),
});

const demoRepository: Repository = {
  async ensureSession() {
    const snapshot = loadDemoSnapshot();
    return snapshot.profile;
  },
  async getSnapshot() {
    return loadDemoSnapshot();
  },
  async createMotorcycle(userId, values) {
    const snapshot = loadDemoSnapshot();
    const now = new Date().toISOString();
    const motorcycle: Motorcycle = {
      id: generateId(),
      userId,
      nickname: values.nickname,
      plateNumber: values.plateNumber,
      engineNumber: values.engineNumber,
      chassisNumber: values.chassisNumber,
      fuelType: values.fuelType,
      transmission: values.transmission,
      brand: values.brand || null,
      model: values.model || null,
      productionYear: values.productionYear || null,
      photoUrl: values.photoUrl || null,
      createdAt: now,
      updatedAt: now,
    };
    snapshot.motorcycles.unshift(motorcycle);
    const components = getTemplateComponents(values.fuelType, values.transmission).map((template) => ({
      id: generateId(),
      userId,
      motorcycleId: motorcycle.id,
      name: template.name,
      kmInterval: template.defaultKmInterval,
      timeIntervalDays: template.defaultTimeIntervalDays,
      warningThreshold: template.warningThreshold,
      notes: template.notes ?? null,
      createdAt: now,
      updatedAt: now,
    }));
    snapshot.serviceComponents.push(...components);
    saveDemoSnapshot(snapshot);
    return motorcycle;
  },
  async updateMotorcycle(id, values) {
    const snapshot = loadDemoSnapshot();
    const target = snapshot.motorcycles.find((motorcycle) => motorcycle.id === id);
    if (!target) {
      throw new Error("Motorcycle not found");
    }
    Object.assign(target, {
      nickname: values.nickname,
      plateNumber: values.plateNumber,
      engineNumber: values.engineNumber,
      chassisNumber: values.chassisNumber,
      fuelType: values.fuelType,
      transmission: values.transmission,
      brand: values.brand || null,
      model: values.model || null,
      productionYear: values.productionYear || null,
      photoUrl: values.photoUrl || null,
      updatedAt: new Date().toISOString(),
    });
    saveDemoSnapshot(snapshot);
    return target;
  },
  async deleteMotorcycle(id) {
    const snapshot = loadDemoSnapshot();
    snapshot.motorcycles = snapshot.motorcycles.filter((motorcycle) => motorcycle.id !== id);
    snapshot.serviceComponents = snapshot.serviceComponents.filter((component) => component.motorcycleId !== id);
    snapshot.serviceLogs = snapshot.serviceLogs.filter((log) => log.motorcycleId !== id);
    snapshot.odometerRecords = snapshot.odometerRecords.filter((record) => record.motorcycleId !== id);
    snapshot.fuelLogs = snapshot.fuelLogs.filter((log) => log.motorcycleId !== id);
    saveDemoSnapshot(snapshot);
  },
  async updateServiceComponent(component) {
    const snapshot = loadDemoSnapshot();
    const target = snapshot.serviceComponents.find((item) => item.id === component.id);
    if (!target) {
      throw new Error("Component not found");
    }
    Object.assign(target, { ...component, updatedAt: new Date().toISOString() });
    saveDemoSnapshot(snapshot);
    return target;
  },
  async createServiceLog(userId, motorcycleId, values) {
    const snapshot = loadDemoSnapshot();
    const now = new Date().toISOString();
    const entry: ServiceLog = {
      id: generateId(),
      userId,
      motorcycleId,
      serviceDate: values.serviceDate,
      odometer: values.odometer,
      serviceType: values.serviceType,
      workshop: values.workshop,
      cost: values.cost,
      notes: values.notes || null,
      nextReminderDate: values.nextReminderDate || null,
      componentIds: values.componentIds,
      createdAt: now,
      updatedAt: now,
    };
    snapshot.serviceLogs.unshift(entry);
    saveDemoSnapshot(snapshot);
    return entry;
  },
  async updateServiceLog(id, values) {
    const snapshot = loadDemoSnapshot();
    const target = snapshot.serviceLogs.find((log) => log.id === id);
    if (!target) {
      throw new Error("Service log not found");
    }
    Object.assign(target, {
      serviceDate: values.serviceDate,
      odometer: values.odometer,
      serviceType: values.serviceType,
      workshop: values.workshop,
      cost: values.cost,
      notes: values.notes || null,
      nextReminderDate: values.nextReminderDate || null,
      componentIds: values.componentIds,
      updatedAt: new Date().toISOString(),
    });
    saveDemoSnapshot(snapshot);
    return target;
  },
  async deleteServiceLog(id) {
    const snapshot = loadDemoSnapshot();
    snapshot.serviceLogs = snapshot.serviceLogs.filter((log) => log.id !== id);
    saveDemoSnapshot(snapshot);
  },
  async createOdometerRecord(userId, motorcycleId, values) {
    const snapshot = loadDemoSnapshot();
    const now = new Date().toISOString();
    const record: OdometerRecord = {
      id: generateId(),
      userId,
      motorcycleId,
      recordedAt: values.recordedAt,
      odometer: values.odometer,
      notes: values.notes || null,
      createdAt: now,
      updatedAt: now,
    };
    snapshot.odometerRecords.unshift(record);
    saveDemoSnapshot(snapshot);
    return record;
  },
  async updateOdometerRecord(id, values) {
    const snapshot = loadDemoSnapshot();
    const target = snapshot.odometerRecords.find((record) => record.id === id);
    if (!target) {
      throw new Error("Odometer record not found");
    }
    Object.assign(target, {
      recordedAt: values.recordedAt,
      odometer: values.odometer,
      notes: values.notes || null,
      updatedAt: new Date().toISOString(),
    });
    saveDemoSnapshot(snapshot);
    return target;
  },
  async deleteOdometerRecord(id) {
    const snapshot = loadDemoSnapshot();
    snapshot.odometerRecords = snapshot.odometerRecords.filter((record) => record.id !== id);
    saveDemoSnapshot(snapshot);
  },
  async createFuelLog(userId, motorcycleId, values) {
    const snapshot = loadDemoSnapshot();
    const now = new Date().toISOString();
    const fuelLog: FuelLog = {
      id: generateId(),
      userId,
      motorcycleId,
      date: values.date,
      odometerKm: values.odometerKm,
      liters: values.liters,
      totalCost: values.totalCost,
      pricePerLiter: getPricePerLiter(values.liters, values.totalCost),
      fullTank: values.fullTank,
      notes: values.notes || null,
      createdAt: now,
      updatedAt: now,
    };
    snapshot.fuelLogs.unshift(fuelLog);
    saveDemoSnapshot(snapshot);
    return fuelLog;
  },
  async updateFuelLog(id, values) {
    const snapshot = loadDemoSnapshot();
    const target = snapshot.fuelLogs.find((fuelLog) => fuelLog.id === id);
    if (!target) {
      throw new Error("Fuel log not found");
    }
    Object.assign(target, {
      date: values.date,
      odometerKm: values.odometerKm,
      liters: values.liters,
      totalCost: values.totalCost,
      pricePerLiter: getPricePerLiter(values.liters, values.totalCost),
      fullTank: values.fullTank,
      notes: values.notes || null,
      updatedAt: new Date().toISOString(),
    });
    saveDemoSnapshot(snapshot);
    return target;
  },
  async deleteFuelLog(id) {
    const snapshot = loadDemoSnapshot();
    snapshot.fuelLogs = snapshot.fuelLogs.filter((fuelLog) => fuelLog.id !== id);
    saveDemoSnapshot(snapshot);
  },
};

const supabaseRepository: Repository = {
  async ensureSession() {
    return OWNER_PROFILE;
  },
  async getSnapshot(_userId) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }

    const [
      motorcyclesResult,
      componentsResult,
      logsResult,
      linksResult,
      odometerResult,
      fuelLogsResult,
    ] = await Promise.all([
      supabase.from("motorcycles").select("*").order("created_at", { ascending: false }),
      supabase.from("service_components").select("*"),
      supabase.from("service_logs").select("*").order("service_date", { ascending: false }),
      supabase.from("service_log_components").select("*"),
      supabase.from("odometer_records").select("*").order("recorded_at", { ascending: false }),
      supabase.from("fuel_logs").select("*").order("date", { ascending: false }),
    ]);

    for (const result of [
      motorcyclesResult,
      componentsResult,
      logsResult,
      linksResult,
      odometerResult,
      fuelLogsResult,
    ]) {
      if (result.error) {
        throw result.error;
      }
    }

    const linkMap = new Map<string, string[]>();
    const links = linksResult.data ?? [];
    const motorcycles = motorcyclesResult.data ?? [];
    const components = componentsResult.data ?? [];
    const logs = logsResult.data ?? [];
    const odometer = odometerResult.data ?? [];
    const fuelLogs = fuelLogsResult.data ?? [];

    links.forEach((link) => {
      const current = linkMap.get(link.service_log_id) ?? [];
      current.push(link.service_component_id);
      linkMap.set(link.service_log_id, current);
    });

    return {
      profile: OWNER_PROFILE,
      motorcycles: motorcycles.map(toCamelMotorcycle),
      serviceComponents: components.map(toCamelComponent),
      serviceLogs: logs.map((row) => toCamelServiceLog(row, linkMap.get(row.id) ?? [])),
      odometerRecords: odometer.map(toCamelOdometer),
      fuelLogs: fuelLogs.map(toCamelFuelLog),
    };
  },
  async createMotorcycle(userId, values) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }

    const payload = {
      user_id: userId,
      nickname: values.nickname,
      plate_number: values.plateNumber,
      engine_number: values.engineNumber,
      chassis_number: values.chassisNumber,
      fuel_type: values.fuelType,
      transmission: values.transmission,
      brand: values.brand || null,
      model: values.model || null,
      production_year: values.productionYear || null,
      photo_url: values.photoUrl || null,
    };

    const { data, error } = await supabase.from("motorcycles").insert(payload).select("*").single();
    if (error) {
      throw error;
    }

    return toCamelMotorcycle(data);
  },
  async updateMotorcycle(id, values) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }

    const { data, error } = await supabase
      .from("motorcycles")
      .update({
        nickname: values.nickname,
        plate_number: values.plateNumber,
        engine_number: values.engineNumber,
        chassis_number: values.chassisNumber,
        fuel_type: values.fuelType,
        transmission: values.transmission,
        brand: values.brand || null,
        model: values.model || null,
        production_year: values.productionYear || null,
        photo_url: values.photoUrl || null,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) {
      throw error;
    }
    return toCamelMotorcycle(data);
  },
  async deleteMotorcycle(id) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }

    const { error } = await supabase.from("motorcycles").delete().eq("id", id);
    if (error) {
      throw error;
    }
  },
  async updateServiceComponent(component) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }

    const { data, error } = await supabase
      .from("service_components")
      .update({
        name: component.name,
        km_interval: component.kmInterval,
        time_interval_days: component.timeIntervalDays,
        warning_threshold: component.warningThreshold,
        notes: component.notes || null,
      })
      .eq("id", component.id)
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return toCamelComponent(data);
  },
  async createServiceLog(userId, motorcycleId, values) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }

    const { data, error } = await supabase
      .from("service_logs")
      .insert({
        user_id: userId,
        motorcycle_id: motorcycleId,
        service_date: values.serviceDate,
        odometer: values.odometer,
        service_type: values.serviceType,
        workshop: values.workshop,
        cost: values.cost,
        notes: values.notes || null,
        next_reminder_date: values.nextReminderDate || null,
      })
      .select("*")
      .single();
    if (error) {
      throw error;
    }

    if (values.componentIds.length > 0) {
      const { error: linkError } = await supabase.from("service_log_components").insert(
        values.componentIds.map((componentId) => ({
          user_id: userId,
          service_log_id: data.id,
          service_component_id: componentId,
        })),
      );
      if (linkError) {
        throw linkError;
      }
    }

    return toCamelServiceLog(data, values.componentIds);
  },
  async updateServiceLog(id, values) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }

    const { data: existing, error: fetchError } = await supabase
      .from("service_logs")
      .select("user_id")
      .eq("id", id)
      .single();
    if (fetchError) {
      throw fetchError;
    }

    const { data, error } = await supabase
      .from("service_logs")
      .update({
        service_date: values.serviceDate,
        odometer: values.odometer,
        service_type: values.serviceType,
        workshop: values.workshop,
        cost: values.cost,
        notes: values.notes || null,
        next_reminder_date: values.nextReminderDate || null,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) {
      throw error;
    }

    await supabase.from("service_log_components").delete().eq("service_log_id", id);

    if (values.componentIds.length > 0) {
      const { error: linkError } = await supabase.from("service_log_components").insert(
        values.componentIds.map((componentId) => ({
          user_id: existing.user_id,
          service_log_id: id,
          service_component_id: componentId,
        })),
      );
      if (linkError) {
        throw linkError;
      }
    }

    return toCamelServiceLog(data, values.componentIds);
  },
  async deleteServiceLog(id) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }

    const { error } = await supabase.from("service_logs").delete().eq("id", id);
    if (error) {
      throw error;
    }
  },
  async createOdometerRecord(userId, motorcycleId, values) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }
    const { data, error } = await supabase
      .from("odometer_records")
      .insert({
        user_id: userId,
        motorcycle_id: motorcycleId,
        recorded_at: values.recordedAt,
        odometer: values.odometer,
        notes: values.notes || null,
      })
      .select("*")
      .single();
    if (error) {
      throw error;
    }
    return toCamelOdometer(data);
  },
  async updateOdometerRecord(id, values) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }
    const { data, error } = await supabase
      .from("odometer_records")
      .update({
        recorded_at: values.recordedAt,
        odometer: values.odometer,
        notes: values.notes || null,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) {
      throw error;
    }
    return toCamelOdometer(data);
  },
  async deleteOdometerRecord(id) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }
    const { error } = await supabase.from("odometer_records").delete().eq("id", id);
    if (error) {
      throw error;
    }
  },
  async createFuelLog(userId, motorcycleId, values) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }

    const { data, error } = await supabase
      .from("fuel_logs")
      .insert({
        user_id: userId,
        motorcycle_id: motorcycleId,
        date: values.date,
        odometer_km: values.odometerKm,
        liters: values.liters,
        total_cost: values.totalCost,
        price_per_liter: getPricePerLiter(values.liters, values.totalCost),
        full_tank: values.fullTank,
        notes: values.notes || null,
      })
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return toCamelFuelLog(data);
  },
  async updateFuelLog(id, values) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }

    const { data, error } = await supabase
      .from("fuel_logs")
      .update({
        date: values.date,
        odometer_km: values.odometerKm,
        liters: values.liters,
        total_cost: values.totalCost,
        price_per_liter: getPricePerLiter(values.liters, values.totalCost),
        full_tank: values.fullTank,
        notes: values.notes || null,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return toCamelFuelLog(data);
  },
  async deleteFuelLog(id) {
    if (!supabase) {
      throw new Error("Supabase client unavailable");
    }

    const { error } = await supabase.from("fuel_logs").delete().eq("id", id);
    if (error) {
      throw error;
    }
  },
};

const withFallback = (primary: Repository, fallback: Repository, label: string, fallbackLabel: string): Repository => {
  const run = async <T>(operation: string, primaryCall: () => Promise<T>, fallbackCall: () => Promise<T>) => {
    try {
      return await primaryCall();
    } catch (error) {
      console.warn(`${label} ${operation} failed; falling back to ${fallbackLabel}.`, error);
      return fallbackCall();
    }
  };

  return {
    ensureSession: () => run("ensureSession", () => primary.ensureSession(), () => fallback.ensureSession()),
    getSnapshot: (userId) => run("getSnapshot", () => primary.getSnapshot(userId), () => fallback.getSnapshot(userId)),
    createMotorcycle: (userId, values) =>
      run("createMotorcycle", () => primary.createMotorcycle(userId, values), () => fallback.createMotorcycle(userId, values)),
    updateMotorcycle: (id, values) =>
      run("updateMotorcycle", () => primary.updateMotorcycle(id, values), () => fallback.updateMotorcycle(id, values)),
    deleteMotorcycle: (id) => run("deleteMotorcycle", () => primary.deleteMotorcycle(id), () => fallback.deleteMotorcycle(id)),
    updateServiceComponent: (component) =>
      run(
        "updateServiceComponent",
        () => primary.updateServiceComponent(component),
        () => fallback.updateServiceComponent(component),
      ),
    createServiceLog: (userId, motorcycleId, values) =>
      run(
        "createServiceLog",
        () => primary.createServiceLog(userId, motorcycleId, values),
        () => fallback.createServiceLog(userId, motorcycleId, values),
      ),
    updateServiceLog: (id, values) =>
      run("updateServiceLog", () => primary.updateServiceLog(id, values), () => fallback.updateServiceLog(id, values)),
    deleteServiceLog: (id) => run("deleteServiceLog", () => primary.deleteServiceLog(id), () => fallback.deleteServiceLog(id)),
    createOdometerRecord: (userId, motorcycleId, values) =>
      run(
        "createOdometerRecord",
        () => primary.createOdometerRecord(userId, motorcycleId, values),
        () => fallback.createOdometerRecord(userId, motorcycleId, values),
      ),
    updateOdometerRecord: (id, values) =>
      run(
        "updateOdometerRecord",
        () => primary.updateOdometerRecord(id, values),
        () => fallback.updateOdometerRecord(id, values),
      ),
    deleteOdometerRecord: (id) =>
      run("deleteOdometerRecord", () => primary.deleteOdometerRecord(id), () => fallback.deleteOdometerRecord(id)),
    createFuelLog: (userId, motorcycleId, values) =>
      run(
        "createFuelLog",
        () => primary.createFuelLog(userId, motorcycleId, values),
        () => fallback.createFuelLog(userId, motorcycleId, values),
      ),
    updateFuelLog: (id, values) =>
      run("updateFuelLog", () => primary.updateFuelLog(id, values), () => fallback.updateFuelLog(id, values)),
    deleteFuelLog: (id) => run("deleteFuelLog", () => primary.deleteFuelLog(id), () => fallback.deleteFuelLog(id)),
  };
};

const resolveRepository = (): Repository => {
  if (requestedDataSource === "firebase") {
    if (isFirebaseConfigured) {
      return withFallback(
        firebaseRepository,
        isSupabaseConfigured ? supabaseRepository : demoRepository,
        "Firebase",
        isSupabaseConfigured ? "Supabase" : "demo data",
      );
    }

    return isSupabaseConfigured ? supabaseRepository : demoRepository;
  }

  if (requestedDataSource === "supabase") {
    return isSupabaseConfigured ? supabaseRepository : demoRepository;
  }

  return isSupabaseConfigured ? supabaseRepository : demoRepository;
};

export const repository: Repository = resolveRepository();
