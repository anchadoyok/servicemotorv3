import { Link } from "react-router-dom";
import { AlertTriangle, Bike, CalendarClock, Droplets, ReceiptText, Wrench } from "lucide-react";

import { FuelTrendChart } from "@/components/charts/FuelTrendChart";
import { ServiceStatusCard } from "@/components/ServiceStatusCard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAppData } from "@/hooks/useAppData";
import { formatDate } from "@/utils/date";
import { formatCurrency, formatNumber } from "@/utils/format";

export const DashboardPage = () => {
  const {
    selectedMotorcycle,
    dashboardStatuses,
    currentOdometer,
    projectedMonthlyDistance,
    selectedLogs,
    fuelDashboardSummary,
    fuelTrendDaily,
  } = useAppData();

  if (!selectedMotorcycle) {
    return (
      <EmptyState
        title="Select a motorcycle"
        description="Choose a motorcycle from the top selector to see service health, due intervals, and maintenance trends."
        action={
          <Link to="/">
            <Button variant="secondary">Go to motorcycle list</Button>
          </Link>
        }
      />
    );
  }

  const summary = dashboardStatuses.reduce(
    (accumulator, item) => {
      accumulator[item.status] += 1;
      return accumulator;
    },
    { good: 0, upcoming: 0, overdue: 0 },
  );

  const nearestDue = [...dashboardStatuses].sort((left, right) => {
    const leftScore = Math.min(left.daysRemaining, left.kmRemaining);
    const rightScore = Math.min(right.daysRemaining, right.kmRemaining);
    return leftScore - rightScore;
  })[0];

  const latestLog = selectedLogs[0];
  const showFuelSection = selectedMotorcycle.fuelType === "bensin";
  const recentFuelTrend = fuelTrendDaily.slice(-6);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${selectedMotorcycle.nickname} dashboard`}
        description="Component health is calculated from each component's latest linked service, using whichever due rule arrives first: time or kilometer interval."
        action={
          <div className="flex gap-2">
            <Link to="/service-log/new">
              <Button>Log service</Button>
            </Link>
            {showFuelSection ? (
              <Link to="/fuel-log/new">
                <Button variant="secondary">Log fuel</Button>
              </Link>
            ) : null}
            <Link to="/setup">
              <Button variant={showFuelSection ? "ghost" : "secondary"}>Setup</Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-stone-500">Current odometer</p>
              <p className="mt-2 text-2xl font-bold text-stone-950">{formatNumber(currentOdometer)} km</p>
            </div>
            <div className="rounded-2xl bg-brand-100 p-3 text-brand-700">
              <Bike className="h-5 w-5" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-stone-500">Projected monthly distance</p>
              <p className="mt-2 text-2xl font-bold text-stone-950">
                {projectedMonthlyDistance ? `${formatNumber(projectedMonthlyDistance)} km` : "Not enough data"}
              </p>
            </div>
            <div className="rounded-2xl bg-accent-100 p-3 text-accent-700">
              <CalendarClock className="h-5 w-5" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-stone-500">Upcoming components</p>
              <p className="mt-2 text-2xl font-bold text-amber-600">{summary.upcoming}</p>
            </div>
            <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
              <Wrench className="h-5 w-5" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-stone-500">Overdue components</p>
              <p className="mt-2 text-2xl font-bold text-rose-600">{summary.overdue}</p>
            </div>
            <div className="rounded-2xl bg-rose-100 p-3 text-rose-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <p className="text-sm uppercase tracking-[0.14em] text-stone-500">Nearest due item</p>
          {nearestDue ? (
            <div className="mt-4 space-y-2">
              <h2 className="text-xl font-semibold text-stone-950">{nearestDue.componentName}</h2>
              <p className="text-sm text-stone-600">
                Due by {formatDate(nearestDue.nextDueDate)} or {formatNumber(nearestDue.nextDueOdometer)} km.
              </p>
              <p className="text-sm text-stone-600">
                Remaining: {formatNumber(Math.abs(nearestDue.kmRemaining))} km {nearestDue.kmRemaining <= 0 ? "over" : "left"} and{" "}
                {Math.abs(nearestDue.daysRemaining)} days {nearestDue.daysRemaining <= 0 ? "over" : "left"}.
              </p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-stone-500">No service components have been created yet.</p>
          )}
        </Card>

        <Card>
          <p className="text-sm uppercase tracking-[0.14em] text-stone-500">Latest service activity</p>
          {latestLog ? (
            <div className="mt-4 space-y-2">
              <h2 className="text-xl font-semibold text-stone-950">{latestLog.serviceType}</h2>
              <p className="text-sm text-stone-600">
                {formatDate(latestLog.serviceDate)} at {formatNumber(latestLog.odometer)} km
              </p>
              <p className="text-sm text-stone-600">{latestLog.workshop}</p>
              {latestLog.notes ? <p className="text-sm text-stone-500">{latestLog.notes}</p> : null}
            </div>
          ) : (
            <p className="mt-4 text-sm text-stone-500">No service log yet. Add the first entry to start tracking due dates.</p>
          )}
        </Card>
      </div>

      {showFuelSection ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-stone-500">Fuel spend this month</p>
                  <p className="mt-2 text-2xl font-bold text-stone-950">
                    {formatCurrency(fuelDashboardSummary.month.totalCost)}
                  </p>
                </div>
                <div className="rounded-2xl bg-brand-100 p-3 text-brand-700">
                  <ReceiptText className="h-5 w-5" />
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-stone-500">Fuel volume this month</p>
                  <p className="mt-2 text-2xl font-bold text-stone-950">
                    {formatNumber(fuelDashboardSummary.month.totalLiters)} L
                  </p>
                </div>
                <div className="rounded-2xl bg-accent-100 p-3 text-accent-700">
                  <Droplets className="h-5 w-5" />
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-stone-500">Average km/l</p>
                  <p className="mt-2 text-2xl font-bold text-stone-950">
                    {fuelDashboardSummary.month.avgKmPerLiter
                      ? `${formatNumber(Number(fuelDashboardSummary.month.avgKmPerLiter.toFixed(1)))} km/L`
                      : "Not enough data"}
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
                  <Bike className="h-5 w-5" />
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-stone-500">Estimated cost per km</p>
                  <p className="mt-2 text-2xl font-bold text-stone-950">
                    {fuelDashboardSummary.month.costPerKm
                      ? `${formatCurrency(fuelDashboardSummary.month.costPerKm)} / km`
                      : "Not enough data"}
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-100 p-3 text-rose-700">
                  <Wrench className="h-5 w-5" />
                </div>
              </div>
            </Card>
          </div>

          {recentFuelTrend.length > 0 ? (
            <FuelTrendChart
              data={recentFuelTrend}
              title="Recent fuel trend"
              description="Daily refill volume and cost for the latest tracked entries."
            />
          ) : (
            <Card>
              <p className="text-sm uppercase tracking-[0.14em] text-stone-500">Fuel tracking</p>
              <p className="mt-4 text-sm text-stone-600">
                No fuel entries yet. Add the first refill to compare monthly fuel spend with service and odometer data.
              </p>
            </Card>
          )}
        </>
      ) : (
        <Card>
          <p className="text-sm uppercase tracking-[0.14em] text-stone-500">Energy tracking</p>
          <p className="mt-4 text-sm text-stone-600">
            Fuel cards are hidden for electric motorcycles so the dashboard stays focused on service intervals and distance.
          </p>
        </Card>
      )}

      {dashboardStatuses.length === 0 ? (
        <EmptyState
          title="No service components available"
          description="Create or reload this motorcycle if the default component template has not been generated yet."
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {dashboardStatuses.map((status) => (
            <ServiceStatusCard key={status.componentId} status={status} />
          ))}
        </div>
      )}
    </div>
  );
};
