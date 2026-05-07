import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, Timestamp, getFirestore } from "firebase-admin/firestore";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

type SupabaseRow = Record<string, unknown>;
type FirestoreDoc = Record<string, unknown>;

type TableName =
  | "profiles"
  | "service_component_templates"
  | "motorcycles"
  | "service_components"
  | "service_logs"
  | "service_log_components"
  | "odometer_records"
  | "fuel_logs";

interface RelationshipRule {
  sourceField: string;
  targetTable: TableName;
}

interface TableDefinition {
  table: TableName;
  fileName: string;
  collection: string;
  relationships: RelationshipRule[];
  mapRow: (row: SupabaseRow, context: MapContext) => FirestoreDoc;
}

interface MapContext {
  validationErrors: string[];
  table: TableName;
  rowId: string;
}

interface CollectionLog {
  table: TableName;
  collection: string;
  inputRowCount: number;
  plannedWriteCount: number;
  writtenCount: number;
  skippedCount: number;
  validationErrors: string[];
  startedAt: string;
  finishedAt: string;
  dryRun: boolean;
  overwrite: boolean;
  sourceFileHash: string | null;
}

const OWNER_ID = "2de38b1d-5edb-4c3e-9762-00f7a7e9f5d6";
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const MIGRATION_DIR = path.resolve(SCRIPT_DIR, "..");
const EXPORTS_DIR = path.join(MIGRATION_DIR, "exports");
const LOGS_DIR = path.join(MIGRATION_DIR, "logs");

const args = new Set(process.argv.slice(2));
const writeMode = args.has("--write");
const dryRun = !writeMode || args.has("--dry-run");
const overwrite = args.has("--overwrite") && writeMode;

if (args.has("--overwrite") && !writeMode) {
  console.warn("Ignoring --overwrite because --write was not passed.");
}

const getString = (row: SupabaseRow, field: string): string => {
  const value = row[field];
  return value === null || value === undefined ? "" : String(value);
};

const getNullableString = (row: SupabaseRow, field: string): string | null => {
  const value = row[field];
  return value === null || value === undefined || value === "" ? null : String(value);
};

const getBoolean = (row: SupabaseRow, field: string, fallback = false): boolean => {
  const value = row[field];
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
};

const getNumber = (row: SupabaseRow, field: string): number => {
  const value = row[field];
  if (typeof value === "number") return value;
  if (value === null || value === undefined || value === "") return 0;
  return Number(value);
};

const getNullableNumber = (row: SupabaseRow, field: string): number | null => {
  const value = row[field];
  if (value === null || value === undefined || value === "") return null;
  return Number(value);
};

const getDateOnly = (row: SupabaseRow, field: string, context: MapContext, optional = false): string | null => {
  const value = getNullableString(row, field);
  if (!value) return optional ? null : "";
  if (!DATE_ONLY_PATTERN.test(value)) {
    context.validationErrors.push(`${context.table}:${context.rowId} has invalid ${field}; expected YYYY-MM-DD.`);
  }
  return value;
};

const getTimestampFields = (row: SupabaseRow, field: "created_at" | "updated_at", context: MapContext) => {
  const raw = getNullableString(row, field);
  const camel = field === "created_at" ? "createdAt" : "updatedAt";
  const rawCamel = field === "created_at" ? "createdAtRaw" : "updatedAtRaw";

  if (!raw) {
    context.validationErrors.push(`${context.table}:${context.rowId} is missing ${field}.`);
    return { [camel]: null, [rawCamel]: null };
  }

  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    context.validationErrors.push(`${context.table}:${context.rowId} has invalid ${field}; cannot parse timestamp.`);
    return { [camel]: raw, [rawCamel]: raw };
  }

  return { [camel]: Timestamp.fromDate(date), [rawCamel]: raw };
};

const withMigrationMetadata = (doc: FirestoreDoc): FirestoreDoc => ({
  ...doc,
  migratedFrom: "supabase",
  migratedAt: FieldValue.serverTimestamp(),
});

const tableDefinitions: TableDefinition[] = [
  {
    table: "profiles",
    fileName: "profiles.json",
    collection: "profiles",
    relationships: [],
    mapRow: (row, context) =>
      withMigrationMetadata({
        id: getString(row, "id"),
        isAnonymous: getBoolean(row, "is_anonymous", true),
        displayName: getNullableString(row, "display_name"),
        ...getTimestampFields(row, "created_at", context),
        ...getTimestampFields(row, "updated_at", context),
      }),
  },
  {
    table: "service_component_templates",
    fileName: "service_component_templates.json",
    collection: "service_component_templates",
    relationships: [],
    mapRow: (row, context) =>
      withMigrationMetadata({
        id: getString(row, "id"),
        profile: getString(row, "profile"),
        name: getString(row, "name"),
        defaultKmInterval: getNumber(row, "default_km_interval"),
        defaultTimeIntervalDays: getNumber(row, "default_time_interval_days"),
        warningThreshold: getNumber(row, "warning_threshold"),
        notes: getNullableString(row, "notes"),
        ...getTimestampFields(row, "created_at", context),
      }),
  },
  {
    table: "motorcycles",
    fileName: "motorcycles.json",
    collection: "motorcycles",
    relationships: [{ sourceField: "user_id", targetTable: "profiles" }],
    mapRow: (row, context) =>
      withMigrationMetadata({
        id: getString(row, "id"),
        userId: getString(row, "user_id"),
        nickname: getString(row, "nickname"),
        plateNumber: getString(row, "plate_number"),
        engineNumber: getString(row, "engine_number"),
        chassisNumber: getString(row, "chassis_number"),
        fuelType: getString(row, "fuel_type"),
        transmission: getString(row, "transmission"),
        brand: getNullableString(row, "brand"),
        model: getNullableString(row, "model"),
        productionYear: getNullableNumber(row, "production_year"),
        photoUrl: getNullableString(row, "photo_url"),
        ...getTimestampFields(row, "created_at", context),
        ...getTimestampFields(row, "updated_at", context),
      }),
  },
  {
    table: "service_components",
    fileName: "service_components.json",
    collection: "service_components",
    relationships: [
      { sourceField: "user_id", targetTable: "profiles" },
      { sourceField: "motorcycle_id", targetTable: "motorcycles" },
    ],
    mapRow: (row, context) =>
      withMigrationMetadata({
        id: getString(row, "id"),
        userId: getString(row, "user_id"),
        motorcycleId: getString(row, "motorcycle_id"),
        name: getString(row, "name"),
        kmInterval: getNumber(row, "km_interval"),
        timeIntervalDays: getNumber(row, "time_interval_days"),
        warningThreshold: getNumber(row, "warning_threshold"),
        notes: getNullableString(row, "notes"),
        ...getTimestampFields(row, "created_at", context),
        ...getTimestampFields(row, "updated_at", context),
      }),
  },
  {
    table: "service_logs",
    fileName: "service_logs.json",
    collection: "service_logs",
    relationships: [
      { sourceField: "user_id", targetTable: "profiles" },
      { sourceField: "motorcycle_id", targetTable: "motorcycles" },
    ],
    mapRow: (row, context) =>
      withMigrationMetadata({
        id: getString(row, "id"),
        userId: getString(row, "user_id"),
        motorcycleId: getString(row, "motorcycle_id"),
        serviceDate: getDateOnly(row, "service_date", context),
        odometer: getNumber(row, "odometer"),
        serviceType: getString(row, "service_type"),
        workshop: getString(row, "workshop"),
        cost: getNumber(row, "cost"),
        notes: getNullableString(row, "notes"),
        nextReminderDate: getDateOnly(row, "next_reminder_date", context, true),
        ...getTimestampFields(row, "created_at", context),
        ...getTimestampFields(row, "updated_at", context),
      }),
  },
  {
    table: "service_log_components",
    fileName: "service_log_components.json",
    collection: "service_log_components",
    relationships: [
      { sourceField: "user_id", targetTable: "profiles" },
      { sourceField: "service_log_id", targetTable: "service_logs" },
      { sourceField: "service_component_id", targetTable: "service_components" },
    ],
    mapRow: (row, context) =>
      withMigrationMetadata({
        id: getString(row, "id"),
        userId: getString(row, "user_id"),
        serviceLogId: getString(row, "service_log_id"),
        serviceComponentId: getString(row, "service_component_id"),
        ...getTimestampFields(row, "created_at", context),
      }),
  },
  {
    table: "odometer_records",
    fileName: "odometer_records.json",
    collection: "odometer_records",
    relationships: [
      { sourceField: "user_id", targetTable: "profiles" },
      { sourceField: "motorcycle_id", targetTable: "motorcycles" },
    ],
    mapRow: (row, context) =>
      withMigrationMetadata({
        id: getString(row, "id"),
        userId: getString(row, "user_id"),
        motorcycleId: getString(row, "motorcycle_id"),
        recordedAt: getDateOnly(row, "recorded_at", context),
        odometer: getNumber(row, "odometer"),
        notes: getNullableString(row, "notes"),
        ...getTimestampFields(row, "created_at", context),
        ...getTimestampFields(row, "updated_at", context),
      }),
  },
  {
    table: "fuel_logs",
    fileName: "fuel_logs.json",
    collection: "fuel_logs",
    relationships: [
      { sourceField: "user_id", targetTable: "profiles" },
      { sourceField: "motorcycle_id", targetTable: "motorcycles" },
    ],
    mapRow: (row, context) =>
      withMigrationMetadata({
        id: getString(row, "id"),
        userId: getString(row, "user_id"),
        motorcycleId: getString(row, "motorcycle_id"),
        date: getDateOnly(row, "date", context),
        odometerKm: getNumber(row, "odometer_km"),
        liters: getNumber(row, "liters"),
        totalCost: getNumber(row, "total_cost"),
        pricePerLiter: getNumber(row, "price_per_liter"),
        fullTank: getBoolean(row, "full_tank"),
        notes: getNullableString(row, "notes"),
        ...getTimestampFields(row, "created_at", context),
        ...getTimestampFields(row, "updated_at", context),
      }),
  },
];

const readExportFile = async (definition: TableDefinition) => {
  const filePath = path.join(EXPORTS_DIR, definition.fileName);
  const text = await readFile(filePath, "utf8");
  const parsed = JSON.parse(text) as unknown;

  if (Array.isArray(parsed)) {
    return { rows: parsed as SupabaseRow[], hash: createHash("sha256").update(text).digest("hex") };
  }

  if (parsed && typeof parsed === "object" && Array.isArray((parsed as { data?: unknown }).data)) {
    return {
      rows: (parsed as { data: SupabaseRow[] }).data,
      hash: createHash("sha256").update(text).digest("hex"),
    };
  }

  throw new Error(`${definition.fileName} must contain a JSON array or an object with a data array.`);
};

const loadExports = async () => {
  const exportsByTable = new Map<TableName, SupabaseRow[]>();
  const hashesByTable = new Map<TableName, string>();
  const validationErrors: string[] = [];

  for (const definition of tableDefinitions) {
    try {
      const { rows, hash } = await readExportFile(definition);
      exportsByTable.set(definition.table, rows);
      hashesByTable.set(definition.table, hash);
    } catch (error) {
      validationErrors.push(`${definition.fileName}: ${error instanceof Error ? error.message : "Unable to read file."}`);
      exportsByTable.set(definition.table, []);
      hashesByTable.set(definition.table, "");
    }
  }

  return { exportsByTable, hashesByTable, validationErrors };
};

const validateExports = (exportsByTable: Map<TableName, SupabaseRow[]>) => {
  const validationErrors: string[] = [];
  const idsByTable = new Map<TableName, Set<string>>();

  for (const definition of tableDefinitions) {
    const ids = new Set<string>();
    const rows = exportsByTable.get(definition.table) ?? [];

    for (const [index, row] of rows.entries()) {
      const id = getString(row, "id");
      if (!id) {
        validationErrors.push(`${definition.table}: row ${index} is missing id.`);
        continue;
      }
      if (ids.has(id)) {
        validationErrors.push(`${definition.table}:${id} is duplicated in export.`);
      }
      ids.add(id);
    }

    idsByTable.set(definition.table, ids);
  }

  const profileIds = idsByTable.get("profiles") ?? new Set<string>();
  if (!profileIds.has(OWNER_ID)) {
    validationErrors.push(`profiles is missing fixed owner/profile ID ${OWNER_ID}.`);
  }

  for (const definition of tableDefinitions) {
    const rows = exportsByTable.get(definition.table) ?? [];
    for (const row of rows) {
      const rowId = getString(row, "id") || "unknown-id";

      for (const relationship of definition.relationships) {
        const targetId = getString(row, relationship.sourceField);
        const targetIds = idsByTable.get(relationship.targetTable) ?? new Set<string>();
        if (!targetId || !targetIds.has(targetId)) {
          validationErrors.push(
            `${definition.table}:${rowId} has ${relationship.sourceField}=${targetId || "<missing>"} with no matching ${relationship.targetTable} row.`,
          );
        }
      }

      const context: MapContext = { validationErrors, table: definition.table, rowId };
      definition.mapRow(row, context);
    }
  }

  return validationErrors;
};

const initializeFirebase = () => {
  if (getApps().length > 0) return;

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT;
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (serviceAccountJson) {
    const serviceAccount = JSON.parse(serviceAccountJson) as Record<string, string>;
    initializeApp({
      credential: cert(serviceAccount),
      projectId: projectId || serviceAccount.project_id,
    });
    return;
  }

  if (projectId && clientEmail && privateKey) {
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
      projectId,
    });
    return;
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS || projectId) {
    initializeApp({ credential: applicationDefault(), projectId });
    return;
  }

  throw new Error(
    "Firebase credentials are not configured. Set FIREBASE_PROJECT_ID plus FIREBASE_SERVICE_ACCOUNT_JSON, FIREBASE_CLIENT_EMAIL/FIREBASE_PRIVATE_KEY, or GOOGLE_APPLICATION_CREDENTIALS.",
  );
};

const writeCollection = async (
  definition: TableDefinition,
  rows: SupabaseRow[],
  validationErrors: string[],
) => {
  const db = getFirestore();
  let writtenCount = 0;
  let skippedCount = 0;
  let batch = db.batch();
  let batchSize = 0;

  const commitBatch = async () => {
    if (batchSize === 0) return;
    await batch.commit();
    batch = db.batch();
    batchSize = 0;
  };

  for (const row of rows) {
    const rowId = getString(row, "id");
    const docRef = db.collection(definition.collection).doc(rowId);
    const existing = await docRef.get();

    if (existing.exists && !overwrite) {
      skippedCount += 1;
      continue;
    }

    const context: MapContext = { validationErrors, table: definition.table, rowId };
    const doc = definition.mapRow(row, context);
    batch.set(docRef, doc, { merge: false });
    writtenCount += 1;
    batchSize += 1;

    if (batchSize >= 450) {
      await commitBatch();
    }
  }

  await commitBatch();
  return { writtenCount, skippedCount };
};

const writeJson = async (fileName: string, data: unknown) => {
  await mkdir(LOGS_DIR, { recursive: true });
  await writeFile(path.join(LOGS_DIR, fileName), `${JSON.stringify(data, null, 2)}\n`, "utf8");
};

const main = async () => {
  await mkdir(EXPORTS_DIR, { recursive: true });
  await mkdir(LOGS_DIR, { recursive: true });

  const startedAt = new Date().toISOString();
  const { exportsByTable, hashesByTable, validationErrors: readErrors } = await loadExports();
  const validationErrors = [...readErrors, ...validateExports(exportsByTable)];
  const collectionLogs: CollectionLog[] = [];

  if (validationErrors.length > 0) {
    for (const definition of tableDefinitions) {
      const rows = exportsByTable.get(definition.table) ?? [];
      collectionLogs.push({
        table: definition.table,
        collection: definition.collection,
        inputRowCount: rows.length,
        plannedWriteCount: rows.length,
        writtenCount: 0,
        skippedCount: 0,
        validationErrors: validationErrors.filter(
          (error) => error.startsWith(definition.table) || error.includes(definition.fileName),
        ),
        startedAt,
        finishedAt: new Date().toISOString(),
        dryRun,
        overwrite,
        sourceFileHash: hashesByTable.get(definition.table) || null,
      });
    }

    await writeJson(`import-summary-${Date.now()}.json`, {
      dryRun,
      overwrite,
      startedAt,
      finishedAt: new Date().toISOString(),
      validationErrors,
      collections: collectionLogs,
    });

    console.error(`Validation failed with ${validationErrors.length} error(s). No Firestore writes were performed.`);
    process.exitCode = 1;
    return;
  }

  if (!dryRun) {
    initializeFirebase();
  }

  for (const definition of tableDefinitions) {
    const rows = exportsByTable.get(definition.table) ?? [];
    const collectionStartedAt = new Date().toISOString();
    const collectionValidationErrors: string[] = [];
    let writtenCount = 0;
    let skippedCount = 0;

    if (!dryRun) {
      const result = await writeCollection(definition, rows, collectionValidationErrors);
      writtenCount = result.writtenCount;
      skippedCount = result.skippedCount;
    }

    const log: CollectionLog = {
      table: definition.table,
      collection: definition.collection,
      inputRowCount: rows.length,
      plannedWriteCount: rows.length,
      writtenCount,
      skippedCount,
      validationErrors: collectionValidationErrors,
      startedAt: collectionStartedAt,
      finishedAt: new Date().toISOString(),
      dryRun,
      overwrite,
      sourceFileHash: hashesByTable.get(definition.table) || null,
    };

    collectionLogs.push(log);
    await writeJson(`${definition.collection}-import-${Date.now()}.json`, log);
  }

  await writeJson(`import-summary-${Date.now()}.json`, {
    dryRun,
    overwrite,
    startedAt,
    finishedAt: new Date().toISOString(),
    validationErrors: [],
    collections: collectionLogs,
  });

  console.log(
    dryRun
      ? "Dry-run completed. No Firestore writes were performed."
      : "Import completed. Existing documents were skipped unless --overwrite was passed.",
  );
};

main().catch(async (error) => {
  await writeJson(`import-error-${Date.now()}.json`, {
    dryRun,
    overwrite,
    finishedAt: new Date().toISOString(),
    message: error instanceof Error ? error.message : "Unknown import error",
  });
  console.error(error instanceof Error ? error.message : "Unknown import error");
  process.exitCode = 1;
});
