import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

type SupabaseRow = Record<string, unknown>;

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
}

const OWNER_ID = "2de38b1d-5edb-4c3e-9762-00f7a7e9f5d6";
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const MIGRATION_DIR = path.resolve(SCRIPT_DIR, "..");
const EXPORTS_DIR = path.join(MIGRATION_DIR, "exports");
const LOGS_DIR = path.join(MIGRATION_DIR, "logs");

const tableDefinitions: TableDefinition[] = [
  { table: "profiles", fileName: "profiles.json", collection: "profiles", relationships: [] },
  {
    table: "service_component_templates",
    fileName: "service_component_templates.json",
    collection: "service_component_templates",
    relationships: [],
  },
  {
    table: "motorcycles",
    fileName: "motorcycles.json",
    collection: "motorcycles",
    relationships: [{ sourceField: "user_id", targetTable: "profiles" }],
  },
  {
    table: "service_components",
    fileName: "service_components.json",
    collection: "service_components",
    relationships: [
      { sourceField: "user_id", targetTable: "profiles" },
      { sourceField: "motorcycle_id", targetTable: "motorcycles" },
    ],
  },
  {
    table: "service_logs",
    fileName: "service_logs.json",
    collection: "service_logs",
    relationships: [
      { sourceField: "user_id", targetTable: "profiles" },
      { sourceField: "motorcycle_id", targetTable: "motorcycles" },
    ],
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
  },
  {
    table: "odometer_records",
    fileName: "odometer_records.json",
    collection: "odometer_records",
    relationships: [
      { sourceField: "user_id", targetTable: "profiles" },
      { sourceField: "motorcycle_id", targetTable: "motorcycles" },
    ],
  },
  {
    table: "fuel_logs",
    fileName: "fuel_logs.json",
    collection: "fuel_logs",
    relationships: [
      { sourceField: "user_id", targetTable: "profiles" },
      { sourceField: "motorcycle_id", targetTable: "motorcycles" },
    ],
  },
];

const getString = (row: SupabaseRow, field: string): string => {
  const value = row[field];
  return value === null || value === undefined ? "" : String(value);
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
  const errors: string[] = [];

  for (const definition of tableDefinitions) {
    try {
      const { rows, hash } = await readExportFile(definition);
      exportsByTable.set(definition.table, rows);
      hashesByTable.set(definition.table, hash);
    } catch (error) {
      errors.push(`${definition.fileName}: ${error instanceof Error ? error.message : "Unable to read file."}`);
      exportsByTable.set(definition.table, []);
      hashesByTable.set(definition.table, "");
    }
  }

  return { exportsByTable, hashesByTable, errors };
};

const validateExportRelationships = (exportsByTable: Map<TableName, SupabaseRow[]>) => {
  const errors: string[] = [];
  const idsByTable = new Map<TableName, Set<string>>();

  for (const definition of tableDefinitions) {
    const ids = new Set<string>();
    for (const row of exportsByTable.get(definition.table) ?? []) {
      const id = getString(row, "id");
      if (id) ids.add(id);
    }
    idsByTable.set(definition.table, ids);
  }

  const profileIds = idsByTable.get("profiles") ?? new Set<string>();
  if (!profileIds.has(OWNER_ID)) {
    errors.push(`profiles export is missing fixed owner/profile ID ${OWNER_ID}.`);
  }

  for (const definition of tableDefinitions) {
    for (const row of exportsByTable.get(definition.table) ?? []) {
      const rowId = getString(row, "id") || "unknown-id";
      for (const relationship of definition.relationships) {
        const targetId = getString(row, relationship.sourceField);
        const targetIds = idsByTable.get(relationship.targetTable) ?? new Set<string>();
        if (!targetId || !targetIds.has(targetId)) {
          errors.push(
            `export:${definition.table}:${rowId} has ${relationship.sourceField}=${targetId || "<missing>"} with no matching ${relationship.targetTable} export row.`,
          );
        }
      }
    }
  }

  return errors;
};

const getCollectionIds = async (collection: string) => {
  const snapshot = await getFirestore().collection(collection).select().get();
  return new Set(snapshot.docs.map((doc) => doc.id));
};

const writeJson = async (fileName: string, data: unknown) => {
  await mkdir(LOGS_DIR, { recursive: true });
  await writeFile(path.join(LOGS_DIR, fileName), `${JSON.stringify(data, null, 2)}\n`, "utf8");
};

const main = async () => {
  await mkdir(LOGS_DIR, { recursive: true });

  const startedAt = new Date().toISOString();
  const { exportsByTable, hashesByTable, errors: readErrors } = await loadExports();
  const exportRelationshipErrors = validateExportRelationships(exportsByTable);

  initializeFirebase();

  const firestoreIdsByTable = new Map<TableName, Set<string>>();
  const collectionReports = [];

  for (const definition of tableDefinitions) {
    const rows = exportsByTable.get(definition.table) ?? [];
    const exportIds = new Set(rows.map((row) => getString(row, "id")).filter(Boolean));
    const firestoreIds = await getCollectionIds(definition.collection);
    firestoreIdsByTable.set(definition.table, firestoreIds);

    const missingDocumentIds = [...exportIds].filter((id) => !firestoreIds.has(id));
    const extraDocumentIds = [...firestoreIds].filter((id) => !exportIds.has(id));

    collectionReports.push({
      table: definition.table,
      collection: definition.collection,
      exportRowCount: rows.length,
      firestoreDocumentCount: firestoreIds.size,
      countsMatch: rows.length === firestoreIds.size,
      missingDocumentIds,
      extraDocumentIds,
      sourceFileHash: hashesByTable.get(definition.table) || null,
    });
  }

  const firestoreRelationshipErrors: string[] = [];

  for (const definition of tableDefinitions) {
    for (const row of exportsByTable.get(definition.table) ?? []) {
      const rowId = getString(row, "id") || "unknown-id";
      const sourceIds = firestoreIdsByTable.get(definition.table) ?? new Set<string>();

      if (!sourceIds.has(rowId)) {
        firestoreRelationshipErrors.push(`firestore:${definition.table}:${rowId} is missing from ${definition.collection}.`);
        continue;
      }

      for (const relationship of definition.relationships) {
        const targetId = getString(row, relationship.sourceField);
        const targetIds = firestoreIdsByTable.get(relationship.targetTable) ?? new Set<string>();
        if (!targetId || !targetIds.has(targetId)) {
          firestoreRelationshipErrors.push(
            `firestore:${definition.table}:${rowId} has ${relationship.sourceField}=${targetId || "<missing>"} with no matching ${relationship.targetTable} document.`,
          );
        }
      }
    }
  }

  const report = {
    startedAt,
    finishedAt: new Date().toISOString(),
    modifiedFirestore: false,
    exportReadErrors: readErrors,
    exportRelationshipErrors,
    firestoreRelationshipErrors,
    collections: collectionReports,
    passed:
      readErrors.length === 0 &&
      exportRelationshipErrors.length === 0 &&
      firestoreRelationshipErrors.length === 0 &&
      collectionReports.every((reportItem) => reportItem.countsMatch && reportItem.missingDocumentIds.length === 0),
  };

  await writeJson(`validation-report-${Date.now()}.json`, report);

  if (!report.passed) {
    console.error("Validation failed. See migration/logs for the validation report.");
    process.exitCode = 1;
    return;
  }

  console.log("Validation passed. Firestore counts and relationships match the exports.");
};

main().catch(async (error) => {
  await writeJson(`validation-error-${Date.now()}.json`, {
    finishedAt: new Date().toISOString(),
    modifiedFirestore: false,
    message: error instanceof Error ? error.message : "Unknown validation error",
  });
  console.error(error instanceof Error ? error.message : "Unknown validation error");
  process.exitCode = 1;
});
