import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";

import { getTemplateComponents } from "@/constants/componentTemplates";
import { ensureFirebaseAuth, firestore } from "@/lib/firebase";
import { generateId } from "@/lib/utils";
import { getPricePerLiter } from "@/utils/fuel";
import type {
  ComponentTemplate,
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
import { OWNER_PROFILE, type AppDataSnapshot, type Repository } from "@/services/repositoryTypes";

type FirestoreRecord = Record<string, unknown>;

const requireFirestore = () => {
  if (!firestore) {
    throw new Error("Firebase client unavailable");
  }
  return firestore;
};

const getFirestoreClient = async () => {
  await ensureFirebaseAuth();
  return requireFirestore();
};

const timestampToString = (value: unknown, rawValue?: unknown): string => {
  if (typeof rawValue === "string" && rawValue) return rawValue;
  if (typeof value === "string") return value;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value && typeof value === "object" && "toDate" in value && typeof value.toDate === "function") {
    return value.toDate().toISOString();
  }
  return new Date().toISOString();
};

const nowFields = () => {
  const raw = new Date().toISOString();
  return {
    createdAt: Timestamp.fromDate(new Date(raw)),
    createdAtRaw: raw,
    updatedAt: Timestamp.fromDate(new Date(raw)),
    updatedAtRaw: raw,
  };
};

const updatedAtFields = () => {
  const raw = new Date().toISOString();
  return {
    updatedAt: Timestamp.fromDate(new Date(raw)),
    updatedAtRaw: raw,
  };
};

const toProfile = (row: FirestoreRecord): Profile => ({
  id: String(row.id),
  isAnonymous: Boolean(row.isAnonymous),
  displayName: (row.displayName as string | null) ?? null,
  createdAt: timestampToString(row.createdAt, row.createdAtRaw),
  updatedAt: timestampToString(row.updatedAt, row.updatedAtRaw),
});

const toMotorcycle = (row: FirestoreRecord): Motorcycle => ({
  id: String(row.id),
  userId: String(row.userId),
  nickname: String(row.nickname),
  plateNumber: String(row.plateNumber),
  engineNumber: String(row.engineNumber),
  chassisNumber: String(row.chassisNumber),
  fuelType: row.fuelType as Motorcycle["fuelType"],
  transmission: row.transmission as Motorcycle["transmission"],
  brand: (row.brand as string | null) ?? null,
  model: (row.model as string | null) ?? null,
  productionYear: (row.productionYear as number | null) ?? null,
  photoUrl: (row.photoUrl as string | null) ?? null,
  createdAt: timestampToString(row.createdAt, row.createdAtRaw),
  updatedAt: timestampToString(row.updatedAt, row.updatedAtRaw),
});

const toComponent = (row: FirestoreRecord): ServiceComponent => ({
  id: String(row.id),
  userId: String(row.userId),
  motorcycleId: String(row.motorcycleId),
  name: String(row.name),
  kmInterval: Number(row.kmInterval),
  timeIntervalDays: Number(row.timeIntervalDays),
  warningThreshold: Number(row.warningThreshold),
  notes: (row.notes as string | null) ?? null,
  createdAt: timestampToString(row.createdAt, row.createdAtRaw),
  updatedAt: timestampToString(row.updatedAt, row.updatedAtRaw),
});

const toServiceLog = (row: FirestoreRecord, componentIds: string[]): ServiceLog => ({
  id: String(row.id),
  userId: String(row.userId),
  motorcycleId: String(row.motorcycleId),
  serviceDate: String(row.serviceDate),
  odometer: Number(row.odometer),
  serviceType: String(row.serviceType),
  workshop: String(row.workshop),
  cost: Number(row.cost),
  notes: (row.notes as string | null) ?? null,
  nextReminderDate: (row.nextReminderDate as string | null) ?? null,
  componentIds,
  createdAt: timestampToString(row.createdAt, row.createdAtRaw),
  updatedAt: timestampToString(row.updatedAt, row.updatedAtRaw),
});

const toOdometer = (row: FirestoreRecord): OdometerRecord => ({
  id: String(row.id),
  userId: String(row.userId),
  motorcycleId: String(row.motorcycleId),
  recordedAt: String(row.recordedAt),
  odometer: Number(row.odometer),
  notes: (row.notes as string | null) ?? null,
  createdAt: timestampToString(row.createdAt, row.createdAtRaw),
  updatedAt: timestampToString(row.updatedAt, row.updatedAtRaw),
});

const toFuelLog = (row: FirestoreRecord): FuelLog => ({
  id: String(row.id),
  userId: String(row.userId),
  motorcycleId: String(row.motorcycleId),
  date: String(row.date),
  odometerKm: Number(row.odometerKm),
  liters: Number(row.liters),
  totalCost: Number(row.totalCost),
  pricePerLiter: Number(row.pricePerLiter),
  fullTank: Boolean(row.fullTank),
  notes: (row.notes as string | null) ?? null,
  createdAt: timestampToString(row.createdAt, row.createdAtRaw),
  updatedAt: timestampToString(row.updatedAt, row.updatedAtRaw),
});

const toTemplate = (row: FirestoreRecord): ComponentTemplate => ({
  profile: row.profile as ComponentTemplate["profile"],
  name: String(row.name),
  defaultKmInterval: Number(row.defaultKmInterval),
  defaultTimeIntervalDays: Number(row.defaultTimeIntervalDays),
  warningThreshold: Number(row.warningThreshold),
  notes: (row.notes as string | undefined) ?? undefined,
});

const readCollection = async (collectionName: string): Promise<FirestoreRecord[]> => {
  const db = await getFirestoreClient();
  const snapshot = await getDocs(collection(db, collectionName));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
};

const readLinkedComponentIds = async () => {
  const rows = await readCollection("service_log_components");
  const linkMap = new Map<string, string[]>();

  rows.forEach((row) => {
    const serviceLogId = String(row.serviceLogId);
    const current = linkMap.get(serviceLogId) ?? [];
    current.push(String(row.serviceComponentId));
    linkMap.set(serviceLogId, current);
  });

  return linkMap;
};

const deleteQuery = async (collectionName: string, fieldName: string, value: string) => {
  const db = await getFirestoreClient();
  const snapshot = await getDocs(query(collection(db, collectionName), where(fieldName, "==", value)));
  if (snapshot.empty) return;

  const batch = writeBatch(db);
  snapshot.docs.forEach((item) => batch.delete(item.ref));
  await batch.commit();
};

const deleteServiceLogLinksForMotorcycle = async (motorcycleId: string) => {
  const db = await getFirestoreClient();
  const logs = await getDocs(query(collection(db, "service_logs"), where("motorcycleId", "==", motorcycleId)));
  await Promise.all(logs.docs.map((item) => deleteQuery("service_log_components", "serviceLogId", item.id)));
};

const getExistingLogUserId = async (id: string) => {
  const db = await getFirestoreClient();
  const snapshot = await getDoc(doc(db, "service_logs", id));
  if (!snapshot.exists()) {
    throw new Error("Service log not found");
  }
  return String(snapshot.data().userId);
};

const readTemplates = async () => {
  const templates = (await readCollection("service_component_templates")).map(toTemplate);
  return templates.length > 0 ? templates : null;
};

const getTemplateComponentsForMotorcycle = async (
  values: MotorcycleFormValues,
): Promise<ComponentTemplate[]> => {
  const importedTemplates = await readTemplates();
  if (!importedTemplates) {
    return getTemplateComponents(values.fuelType, values.transmission);
  }

  const profile =
    values.fuelType === "listrik" ? "listrik" : values.transmission === "matic" ? "bensin_matic" : "bensin_manual";
  return importedTemplates.filter((template) => template.profile === profile);
};

export const firebaseRepository: Repository = {
  async ensureSession() {
    const db = await getFirestoreClient();
    const snapshot = await getDoc(doc(db, "profiles", OWNER_PROFILE.id));
    return snapshot.exists() ? toProfile({ id: snapshot.id, ...snapshot.data() }) : OWNER_PROFILE;
  },
  async getSnapshot() {
    const [profile, motorcycles, components, logs, odometer, fuelLogs, linkMap] = await Promise.all([
      firebaseRepository.ensureSession(),
      readCollection("motorcycles"),
      readCollection("service_components"),
      readCollection("service_logs"),
      readCollection("odometer_records"),
      readCollection("fuel_logs"),
      readLinkedComponentIds(),
    ]);

    return {
      profile,
      motorcycles: motorcycles.map(toMotorcycle).sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
      serviceComponents: components.map(toComponent),
      serviceLogs: logs
        .map((row) => toServiceLog(row, linkMap.get(String(row.id)) ?? []))
        .sort((left, right) => right.serviceDate.localeCompare(left.serviceDate)),
      odometerRecords: odometer.map(toOdometer).sort((left, right) => right.recordedAt.localeCompare(left.recordedAt)),
      fuelLogs: fuelLogs.map(toFuelLog).sort((left, right) => right.date.localeCompare(left.date)),
    } satisfies AppDataSnapshot;
  },
  async createMotorcycle(userId, values) {
    const db = await getFirestoreClient();
    const id = generateId();
    const timestampFields = nowFields();
    const payload = {
      id,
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
      ...timestampFields,
    };

    const batch = writeBatch(db);
    batch.set(doc(db, "motorcycles", id), payload);

    const templates = await getTemplateComponentsForMotorcycle(values);
    templates.forEach((template) => {
      const componentId = generateId();
      batch.set(doc(db, "service_components", componentId), {
        id: componentId,
        userId,
        motorcycleId: id,
        name: template.name,
        kmInterval: template.defaultKmInterval,
        timeIntervalDays: template.defaultTimeIntervalDays,
        warningThreshold: template.warningThreshold,
        notes: template.notes ?? null,
        ...timestampFields,
      });
    });

    await batch.commit();
    return toMotorcycle(payload);
  },
  async updateMotorcycle(id, values) {
    const db = await getFirestoreClient();
    const ref = doc(db, "motorcycles", id);
    const payload = {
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
      ...updatedAtFields(),
    };
    await updateDoc(ref, payload);
    const snapshot = await getDoc(ref);
    if (!snapshot.exists()) {
      throw new Error("Motorcycle not found");
    }
    return toMotorcycle({ id: snapshot.id, ...snapshot.data() });
  },
  async deleteMotorcycle(id) {
    const db = await getFirestoreClient();
    await deleteServiceLogLinksForMotorcycle(id);
    await deleteDoc(doc(db, "motorcycles", id));
    await Promise.all([
      deleteQuery("service_components", "motorcycleId", id),
      deleteQuery("service_logs", "motorcycleId", id),
      deleteQuery("odometer_records", "motorcycleId", id),
      deleteQuery("fuel_logs", "motorcycleId", id),
    ]);
  },
  async updateServiceComponent(component) {
    const db = await getFirestoreClient();
    const ref = doc(db, "service_components", component.id);
    await updateDoc(ref, {
      name: component.name,
      kmInterval: component.kmInterval,
      timeIntervalDays: component.timeIntervalDays,
      warningThreshold: component.warningThreshold,
      notes: component.notes || null,
      ...updatedAtFields(),
    });
    const snapshot = await getDoc(ref);
    if (!snapshot.exists()) {
      throw new Error("Component not found");
    }
    return toComponent({ id: snapshot.id, ...snapshot.data() });
  },
  async createServiceLog(userId, motorcycleId, values) {
    const db = await getFirestoreClient();
    const id = generateId();
    const timestampFields = nowFields();
    const payload = {
      id,
      userId,
      motorcycleId,
      serviceDate: values.serviceDate,
      odometer: values.odometer,
      serviceType: values.serviceType,
      workshop: values.workshop,
      cost: values.cost,
      notes: values.notes || null,
      nextReminderDate: values.nextReminderDate || null,
      ...timestampFields,
    };

    const batch = writeBatch(db);
    batch.set(doc(db, "service_logs", id), payload);
    values.componentIds.forEach((componentId) => {
      const linkId = generateId();
      batch.set(doc(db, "service_log_components", linkId), {
        id: linkId,
        userId,
        serviceLogId: id,
        serviceComponentId: componentId,
        createdAt: timestampFields.createdAt,
        createdAtRaw: timestampFields.createdAtRaw,
      });
    });
    await batch.commit();

    return toServiceLog(payload, values.componentIds);
  },
  async updateServiceLog(id, values) {
    const db = await getFirestoreClient();
    const userId = await getExistingLogUserId(id);
    const ref = doc(db, "service_logs", id);
    await updateDoc(ref, {
      serviceDate: values.serviceDate,
      odometer: values.odometer,
      serviceType: values.serviceType,
      workshop: values.workshop,
      cost: values.cost,
      notes: values.notes || null,
      nextReminderDate: values.nextReminderDate || null,
      ...updatedAtFields(),
    });

    await deleteQuery("service_log_components", "serviceLogId", id);

    const batch = writeBatch(db);
    const timestampFields = nowFields();
    values.componentIds.forEach((componentId) => {
      const linkId = generateId();
      batch.set(doc(db, "service_log_components", linkId), {
        id: linkId,
        userId,
        serviceLogId: id,
        serviceComponentId: componentId,
        createdAt: timestampFields.createdAt,
        createdAtRaw: timestampFields.createdAtRaw,
      });
    });
    await batch.commit();

    const snapshot = await getDoc(ref);
    if (!snapshot.exists()) {
      throw new Error("Service log not found");
    }
    return toServiceLog({ id: snapshot.id, ...snapshot.data() }, values.componentIds);
  },
  async deleteServiceLog(id) {
    const db = await getFirestoreClient();
    await deleteDoc(doc(db, "service_logs", id));
    await deleteQuery("service_log_components", "serviceLogId", id);
  },
  async createOdometerRecord(userId, motorcycleId, values) {
    const db = await getFirestoreClient();
    const id = generateId();
    const payload = {
      id,
      userId,
      motorcycleId,
      recordedAt: values.recordedAt,
      odometer: values.odometer,
      notes: values.notes || null,
      ...nowFields(),
    };
    await setDoc(doc(db, "odometer_records", id), payload);
    return toOdometer(payload);
  },
  async updateOdometerRecord(id, values) {
    const db = await getFirestoreClient();
    const ref = doc(db, "odometer_records", id);
    await updateDoc(ref, {
      recordedAt: values.recordedAt,
      odometer: values.odometer,
      notes: values.notes || null,
      ...updatedAtFields(),
    });
    const snapshot = await getDoc(ref);
    if (!snapshot.exists()) {
      throw new Error("Odometer record not found");
    }
    return toOdometer({ id: snapshot.id, ...snapshot.data() });
  },
  async deleteOdometerRecord(id) {
    const db = await getFirestoreClient();
    await deleteDoc(doc(db, "odometer_records", id));
  },
  async createFuelLog(userId, motorcycleId, values) {
    const db = await getFirestoreClient();
    const id = generateId();
    const payload = {
      id,
      userId,
      motorcycleId,
      date: values.date,
      odometerKm: values.odometerKm,
      liters: values.liters,
      totalCost: values.totalCost,
      pricePerLiter: getPricePerLiter(values.liters, values.totalCost),
      fullTank: values.fullTank,
      notes: values.notes || null,
      ...nowFields(),
    };
    await setDoc(doc(db, "fuel_logs", id), payload);
    return toFuelLog(payload);
  },
  async updateFuelLog(id, values) {
    const db = await getFirestoreClient();
    const ref = doc(db, "fuel_logs", id);
    await updateDoc(ref, {
      date: values.date,
      odometerKm: values.odometerKm,
      liters: values.liters,
      totalCost: values.totalCost,
      pricePerLiter: getPricePerLiter(values.liters, values.totalCost),
      fullTank: values.fullTank,
      notes: values.notes || null,
      ...updatedAtFields(),
    });
    const snapshot = await getDoc(ref);
    if (!snapshot.exists()) {
      throw new Error("Fuel log not found");
    }
    return toFuelLog({ id: snapshot.id, ...snapshot.data() });
  },
  async deleteFuelLog(id) {
    const db = await getFirestoreClient();
    await deleteDoc(doc(db, "fuel_logs", id));
  },
};
