import { Suspense, lazy, type ReactNode } from "react";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";

import { AppInitializer } from "@/components/layout/AppInitializer";
import { AppShell } from "@/components/layout/AppShell";
import { LoadingState } from "@/components/ui/Feedback";

const HomePage = lazy(() => import("@/pages/HomePage").then((module) => ({ default: module.HomePage })));
const DashboardPage = lazy(() =>
  import("@/pages/DashboardPage").then((module) => ({ default: module.DashboardPage })),
);
const MotorcycleFormPage = lazy(() =>
  import("@/pages/MotorcycleFormPage").then((module) => ({ default: module.MotorcycleFormPage })),
);
const MotorcycleSettingsPage = lazy(() =>
  import("@/pages/MotorcycleSettingsPage").then((module) => ({ default: module.MotorcycleSettingsPage })),
);
const OdometerHistoryPage = lazy(() =>
  import("@/pages/OdometerHistoryPage").then((module) => ({ default: module.OdometerHistoryPage })),
);
const ServiceLogPage = lazy(() =>
  import("@/pages/ServiceLogPage").then((module) => ({ default: module.ServiceLogPage })),
);
const ServiceLogFormPage = lazy(() =>
  import("@/pages/ServiceLogFormPage").then((module) => ({ default: module.ServiceLogFormPage })),
);
const FuelLogPage = lazy(() =>
  import("@/pages/FuelLogPage").then((module) => ({ default: module.FuelLogPage })),
);
const FuelLogFormPage = lazy(() =>
  import("@/pages/FuelLogFormPage").then((module) => ({ default: module.FuelLogFormPage })),
);
const SetupPage = lazy(() => import("@/pages/SetupPage").then((module) => ({ default: module.SetupPage })));

const withSuspense = (element: ReactNode) => (
  <Suspense fallback={<LoadingState message="Loading page..." />}>{element}</Suspense>
);

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: withSuspense(<HomePage />) },
      { path: "dashboard", element: withSuspense(<DashboardPage />) },
      { path: "motorcycles/new", element: withSuspense(<MotorcycleFormPage />) },
      { path: "motorcycles/:motorcycleId/edit", element: withSuspense(<MotorcycleFormPage />) },
      { path: "service-log", element: withSuspense(<ServiceLogPage />) },
      { path: "service-log/new", element: withSuspense(<ServiceLogFormPage />) },
      { path: "service-log/:serviceLogId/edit", element: withSuspense(<ServiceLogFormPage />) },
      { path: "fuel-log", element: withSuspense(<FuelLogPage />) },
      { path: "fuel-log/new", element: withSuspense(<FuelLogFormPage />) },
      { path: "fuel-log/:fuelLogId/edit", element: withSuspense(<FuelLogFormPage />) },
      { path: "odometer", element: withSuspense(<OdometerHistoryPage />) },
      { path: "settings", element: withSuspense(<MotorcycleSettingsPage />) },
      { path: "setup", element: withSuspense(<SetupPage />) },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);

const App = () => (
  <AppInitializer>
    <RouterProvider router={router} />
  </AppInitializer>
);

export default App;
