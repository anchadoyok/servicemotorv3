# Motor Service App

Motorcycle maintenance tracker built with React, TypeScript, Vite, Tailwind CSS, Supabase, React Router, Zustand, `date-fns`, and Recharts.

## What this app includes

- Multi-motorcycle support with persistent selected motorcycle
- Dashboard with service component health status
- Service log CRUD with linked components and maintenance cost summary
- Fuel log CRUD with refill analytics and cost tracking
- Odometer history CRUD with average daily and estimated monthly distance
- Motorcycle settings with per-component interval customization
- Anonymous Supabase auth bootstrap
- Demo mode when Supabase env vars are missing
- Vercel-ready SPA deployment

## Current app structure

```text
src/
|-- App.tsx
|-- main.tsx
|-- index.css
|-- components/
|   |-- MotorcycleCard.tsx
|   |-- ServiceStatusCard.tsx
|   |-- charts/
|   |-- forms/
|   |-- layout/
|   `-- ui/
|-- constants/
|   `-- componentTemplates.ts
|-- hooks/
|   `-- useAppData.ts
|-- lib/
|   |-- demoData.ts
|   |-- supabase.ts
|   `-- utils.ts
|-- pages/
|   |-- DashboardPage.tsx
|   |-- FuelLogFormPage.tsx
|   |-- FuelLogPage.tsx
|   |-- HomePage.tsx
|   |-- MotorcycleFormPage.tsx
|   |-- MotorcycleSettingsPage.tsx
|   |-- OdometerHistoryPage.tsx
|   |-- ServiceLogFormPage.tsx
|   |-- ServiceLogPage.tsx
|   `-- SetupPage.tsx
|-- services/
|   `-- repository.ts
|-- store/
|   `-- appStore.ts
|-- types/
|   `-- domain.ts
`-- utils/
    |-- date.ts
    |-- fuel.ts
    |-- format.ts
    |-- odometer.ts
    `-- serviceStatus.ts
```

## Local setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and set:

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

If env vars are missing, the app still runs using local demo data.

### 3. Apply the Supabase schema

Run the SQL from [supabase/schema.sql](/C:/Users/ancha/OneDrive/Documents/motor-service-app/supabase/schema.sql) in your Supabase SQL editor.

If you are upgrading an existing database, also run [supabase/migrations/20260410_add_fuel_logs_and_expand_service_templates.sql](/C:/Users/ancha/OneDrive/Documents/motor-service-app/supabase/migrations/20260410_add_fuel_logs_and_expand_service_templates.sql).

Also enable anonymous sign-ins in Supabase Auth.

### 4. Start the app

```bash
npm run dev
```

## Vercel deployment

- Framework preset: `Vite`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

The included [vercel.json](/C:/Users/ancha/OneDrive/Documents/motor-service-app/vercel.json) keeps client-side routing working.

## Main screens

- `/`: motorcycle selector home
- `/dashboard`: maintenance dashboard
- `/service-log`: service history
- `/service-log/new`: add service entry
- `/fuel-log`: fuel history
- `/fuel-log/new`: add fuel entry
- `/odometer`: odometer history
- `/settings`: motorcycle settings
- `/setup`: setup instructions for Supabase and deployment

## Supabase tables

- `profiles`
- `motorcycles`
- `service_component_templates`
- `service_components`
- `service_logs`
- `service_log_components`
- `odometer_records`
- `fuel_logs`

## Fuel tracking notes

- Fuel tracking is intended for combustion motorcycles.
- Electric motorcycles keep the route available, but the UI shows a not-applicable state instead of forcing fuel inputs.
- Fuel efficiency prefers full-tank segments when enough data exists, then falls back to a simpler distance-versus-total-liters estimate.
