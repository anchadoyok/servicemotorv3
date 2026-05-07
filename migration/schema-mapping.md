# Supabase to Firestore Schema Mapping

## Table to Collection Mapping

| Supabase table | Firestore collection | Document ID |
| --- | --- | --- |
| `profiles` | `profiles` | Original `profiles.id` |
| `service_component_templates` | `service_component_templates` | Original `service_component_templates.id` |
| `motorcycles` | `motorcycles` | Original `motorcycles.id` |
| `service_components` | `service_components` | Original `service_components.id` |
| `service_logs` | `service_logs` | Original `service_logs.id` |
| `service_log_components` | `service_log_components` | Original `service_log_components.id` |
| `odometer_records` | `odometer_records` | Original `odometer_records.id` |
| `fuel_logs` | `fuel_logs` | Original `fuel_logs.id` |

## ID Preservation Rules

- Preserve every Supabase UUID as the Firestore document ID.
- Preserve the same UUID in the document's `id` field.
- Preserve the fixed owner/profile ID `2de38b1d-5edb-4c3e-9762-00f7a7e9f5d6`.
- Do not rewrite `user_id` to a Firebase Auth UID in the first migration.
- If Firebase Auth is introduced later, store the Firebase UID as a separate profile field such as `firebaseUid`.

## Relationship Preservation Rules

The migration must preserve these relationships as string ID fields:

| Source field | Target collection |
| --- | --- |
| `motorcycles.user_id` | `profiles` |
| `service_components.user_id` | `profiles` |
| `service_components.motorcycle_id` | `motorcycles` |
| `service_logs.user_id` | `profiles` |
| `service_logs.motorcycle_id` | `motorcycles` |
| `service_log_components.user_id` | `profiles` |
| `service_log_components.service_log_id` | `service_logs` |
| `service_log_components.service_component_id` | `service_components` |
| `odometer_records.user_id` | `profiles` |
| `odometer_records.motorcycle_id` | `motorcycles` |
| `fuel_logs.user_id` | `profiles` |
| `fuel_logs.motorcycle_id` | `motorcycles` |

The first Firestore model should keep top-level collections rather than nested subcollections. This makes validation, rollback comparison, and repository migration simpler.

## Field Mapping

### `profiles`

| Supabase field | Firestore field |
| --- | --- |
| `id` | `id` |
| `is_anonymous` | `isAnonymous` |
| `display_name` | `displayName` |
| `created_at` | `createdAt`, `createdAtRaw` |
| `updated_at` | `updatedAt`, `updatedAtRaw` |

### `service_component_templates`

| Supabase field | Firestore field |
| --- | --- |
| `id` | `id` |
| `profile` | `profile` |
| `name` | `name` |
| `default_km_interval` | `defaultKmInterval` |
| `default_time_interval_days` | `defaultTimeIntervalDays` |
| `warning_threshold` | `warningThreshold` |
| `notes` | `notes` |
| `created_at` | `createdAt`, `createdAtRaw` |

### `motorcycles`

| Supabase field | Firestore field |
| --- | --- |
| `id` | `id` |
| `user_id` | `userId` |
| `nickname` | `nickname` |
| `plate_number` | `plateNumber` |
| `engine_number` | `engineNumber` |
| `chassis_number` | `chassisNumber` |
| `fuel_type` | `fuelType` |
| `transmission` | `transmission` |
| `brand` | `brand` |
| `model` | `model` |
| `production_year` | `productionYear` |
| `photo_url` | `photoUrl` |
| `created_at` | `createdAt`, `createdAtRaw` |
| `updated_at` | `updatedAt`, `updatedAtRaw` |

### `service_components`

| Supabase field | Firestore field |
| --- | --- |
| `id` | `id` |
| `user_id` | `userId` |
| `motorcycle_id` | `motorcycleId` |
| `name` | `name` |
| `km_interval` | `kmInterval` |
| `time_interval_days` | `timeIntervalDays` |
| `warning_threshold` | `warningThreshold` |
| `notes` | `notes` |
| `created_at` | `createdAt`, `createdAtRaw` |
| `updated_at` | `updatedAt`, `updatedAtRaw` |

### `service_logs`

| Supabase field | Firestore field |
| --- | --- |
| `id` | `id` |
| `user_id` | `userId` |
| `motorcycle_id` | `motorcycleId` |
| `service_date` | `serviceDate` |
| `odometer` | `odometer` |
| `service_type` | `serviceType` |
| `workshop` | `workshop` |
| `cost` | `cost` |
| `notes` | `notes` |
| `next_reminder_date` | `nextReminderDate` |
| `created_at` | `createdAt`, `createdAtRaw` |
| `updated_at` | `updatedAt`, `updatedAtRaw` |

### `service_log_components`

| Supabase field | Firestore field |
| --- | --- |
| `id` | `id` |
| `user_id` | `userId` |
| `service_log_id` | `serviceLogId` |
| `service_component_id` | `serviceComponentId` |
| `created_at` | `createdAt`, `createdAtRaw` |

### `odometer_records`

| Supabase field | Firestore field |
| --- | --- |
| `id` | `id` |
| `user_id` | `userId` |
| `motorcycle_id` | `motorcycleId` |
| `recorded_at` | `recordedAt` |
| `odometer` | `odometer` |
| `notes` | `notes` |
| `created_at` | `createdAt`, `createdAtRaw` |
| `updated_at` | `updatedAt`, `updatedAtRaw` |

### `fuel_logs`

| Supabase field | Firestore field |
| --- | --- |
| `id` | `id` |
| `user_id` | `userId` |
| `motorcycle_id` | `motorcycleId` |
| `date` | `date` |
| `odometer_km` | `odometerKm` |
| `liters` | `liters` |
| `total_cost` | `totalCost` |
| `price_per_liter` | `pricePerLiter` |
| `full_tank` | `fullTank` |
| `notes` | `notes` |
| `created_at` | `createdAt`, `createdAtRaw` |
| `updated_at` | `updatedAt`, `updatedAtRaw` |

## Date and Timestamp Handling

- Keep date-only fields as `YYYY-MM-DD` strings:
  - `serviceDate`
  - `nextReminderDate`
  - `recordedAt`
  - `date`
- Convert timestamp fields to Firestore Timestamp only if safely parseable:
  - `createdAt`
  - `updatedAt`
- Always preserve raw timestamp source values:
  - `createdAtRaw`
  - `updatedAtRaw`
- If a timestamp cannot be parsed safely, keep the raw string and record a validation error before import.
