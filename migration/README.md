# Firebase Migration Tooling

This folder contains the planning notes and scripts for moving the motorcycle service app data from Supabase to Firestore.

Supabase remains the source of truth until production cutover is explicitly approved. These tools must be used against a Firebase staging project first. Do not remove Supabase code, delete Supabase data, or change Vercel production settings during this phase.

## Overview

The first migration keeps GitHub + Vercel + Firebase. Hosting stays on Vercel, and Firebase is used only as the target data backend for staging validation.

Approved migration decisions:

- Preserve every original Supabase UUID as the Firestore document ID.
- Preserve `id` inside each Firestore document.
- Keep the fixed owner/profile ID: `2de38b1d-5edb-4c3e-9762-00f7a7e9f5d6`.
- Do not rewrite `user_id` fields to Firebase Auth UIDs in the first migration.
- Keep date-only fields as `YYYY-MM-DD` strings.
- Convert `created_at` and `updated_at` to Firestore Timestamp when safe, and also store raw values as `createdAtRaw` and `updatedAtRaw`.
- Use JSON exports, not CSV.
- Do not overwrite existing Firestore documents unless `--overwrite` is explicitly passed with `--write`.
- Never commit Firebase service account JSON or secrets.

## Required Supabase JSON Export Files

Place exported JSON files in:

```text
migration/exports/
```

Expected file names:

```text
profiles.json
service_component_templates.json
motorcycles.json
service_components.json
service_logs.json
service_log_components.json
odometer_records.json
fuel_logs.json
```

Each file should contain a JSON array of rows exported from the matching Supabase table.

Example:

```json
[
  {
    "id": "uuid",
    "created_at": "2026-04-10T00:00:00+00:00"
  }
]
```

## Firebase Staging Setup Notes

Use a Firebase staging project first.

Required environment variables for write or validation commands:

```bash
FIREBASE_PROJECT_ID=your-staging-project-id
```

Provide Admin SDK credentials through environment variables. Recommended options:

```bash
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
```

or:

```bash
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

Do not commit service account JSON files. If you use `GOOGLE_APPLICATION_CREDENTIALS`, point it to a local untracked file outside commits.

## Dry Run

Dry-run is the default behavior. It reads exports, validates relationships, creates logs, and does not write to Firestore.

```bash
npm run migration:dry-run
```

Equivalent direct command:

```bash
npx tsx migration/scripts/import-supabase-to-firestore.ts --dry-run
```

## Import

Import requires `--write`. Without `--write`, the importer stays in dry-run mode.

```bash
npm run migration:import
```

Equivalent direct command:

```bash
npx tsx migration/scripts/import-supabase-to-firestore.ts --write
```

By default, existing Firestore documents are skipped. To overwrite existing documents, explicitly pass the dangerous flag:

```bash
npx tsx migration/scripts/import-supabase-to-firestore.ts --write --overwrite
```

Do not use `--overwrite` unless the target Firebase project is staging or has been intentionally prepared for replacement.

## Validation

Validation compares export row counts with Firestore document counts and checks relationships after import. It does not modify Firestore data.

```bash
npm run migration:validate
```

Equivalent direct command:

```bash
npx tsx migration/scripts/validate-firestore-import.ts
```

Reports are written to:

```text
migration/logs/
```

## Rollback Notes

Before production cutover:

- Keep Supabase as production source of truth.
- Keep Vercel production environment variables pointed at Supabase.
- Keep Supabase tables, policies, migrations, and data intact.
- Keep Supabase repository code intact.
- Treat Firebase staging data as disposable until validation passes.

If Firebase import or validation fails:

1. Leave production on Supabase.
2. Fix exports, mapping, or script logic.
3. Re-run dry-run.
4. Re-import into a clean Firebase staging project or empty staging collections.
5. Validate again before any production switch.
