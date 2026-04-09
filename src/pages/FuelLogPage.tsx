import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { FuelTrendChart } from "@/components/charts/FuelTrendChart";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAppData } from "@/hooks/useAppData";
import { formatDate } from "@/utils/date";
import { buildFuelTrendPoints, filterFuelLogsByDateRange, getFuelSummary } from "@/utils/fuel";
import { formatCurrency, formatNumber } from "@/utils/format";

export const FuelLogPage = () => {
  const {
    selectedMotorcycle,
    selectedFuelLogs,
    selectedOdometerRecords,
    selectedLogs,
    fuelDashboardSummary,
    deleteFuelLog,
  } = useAppData();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [trendMode, setTrendMode] = useState<"day" | "week">("day");

  const filteredFuelLogs = useMemo(
    () => filterFuelLogsByDateRange(selectedFuelLogs, startDate, endDate),
    [selectedFuelLogs, startDate, endDate],
  );

  const filteredSummary = useMemo(
    () => getFuelSummary(filteredFuelLogs, selectedOdometerRecords, selectedLogs),
    [filteredFuelLogs, selectedOdometerRecords, selectedLogs],
  );

  const trendData = useMemo(
    () => buildFuelTrendPoints(filteredFuelLogs, selectedOdometerRecords, selectedLogs, trendMode),
    [filteredFuelLogs, selectedOdometerRecords, selectedLogs, trendMode],
  );

  if (!selectedMotorcycle) {
    return (
      <EmptyState
        title="Select a motorcycle"
        description="Fuel logs are tracked per motorcycle, so choose one first from the header selector."
      />
    );
  }

  if (selectedMotorcycle.fuelType === "listrik") {
    return (
      <EmptyState
        title="Fuel log is not applicable"
        description="This motorcycle is marked as electric, so fuel tracking is intentionally hidden to keep the app practical."
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fuel log"
        description="Track refills, daily commuting cost, and simple fuel efficiency against odometer movement."
        action={
          <Link to="/fuel-log/new">
            <Button>Add fuel entry</Button>
          </Link>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <p className="text-sm text-stone-500">Total fuel cost</p>
          <p className="mt-2 text-2xl font-bold text-stone-950">{formatCurrency(filteredSummary.totalCost)}</p>
          <p className="mt-1 text-sm text-stone-500">{filteredSummary.logCount} entries in current filter</p>
        </Card>
        <Card>
          <p className="text-sm text-stone-500">Total liters</p>
          <p className="mt-2 text-2xl font-bold text-stone-950">{formatNumber(filteredSummary.totalLiters)} L</p>
          <p className="mt-1 text-sm text-stone-500">
            Distance tracked:{" "}
            {filteredSummary.totalDistanceKm ? `${formatNumber(filteredSummary.totalDistanceKm)} km` : "Not enough data"}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-stone-500">Average km/l</p>
          <p className="mt-2 text-2xl font-bold text-stone-950">
            {filteredSummary.avgKmPerLiter ? `${formatNumber(Number(filteredSummary.avgKmPerLiter.toFixed(1)))} km/L` : "Not enough data"}
          </p>
          <p className="mt-1 text-sm text-stone-500">Full tank entries improve this estimate.</p>
        </Card>
        <Card>
          <p className="text-sm text-stone-500">Estimated cost per km</p>
          <p className="mt-2 text-2xl font-bold text-stone-950">
            {filteredSummary.costPerKm ? `${formatCurrency(filteredSummary.costPerKm)} / km` : "Not enough data"}
          </p>
          <p className="mt-1 text-sm text-stone-500">Derived from fuel cost versus tracked distance.</p>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <p className="text-sm text-stone-500">Fuel today</p>
          <p className="mt-2 text-2xl font-bold text-stone-950">{formatNumber(fuelDashboardSummary.todayLiters)} L</p>
        </Card>
        <Card>
          <p className="text-sm text-stone-500">Fuel this week</p>
          <p className="mt-2 text-2xl font-bold text-stone-950">{formatNumber(fuelDashboardSummary.weekLiters)} L</p>
        </Card>
        <Card>
          <p className="text-sm text-stone-500">Fuel cost today</p>
          <p className="mt-2 text-2xl font-bold text-stone-950">{formatCurrency(fuelDashboardSummary.todayCost)}</p>
        </Card>
        <Card>
          <p className="text-sm text-stone-500">Fuel cost this week</p>
          <p className="mt-2 text-2xl font-bold text-stone-950">{formatCurrency(fuelDashboardSummary.weekCost)}</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr,220px,220px]">
        <Card>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-stone-500">Trend mode</p>
              <p className="mt-1 text-sm text-stone-600">
                Switch between daily and weekly aggregation without losing the same fuel dataset.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant={trendMode === "day" ? "primary" : "secondary"} onClick={() => setTrendMode("day")}>
                Daily
              </Button>
              <Button variant={trendMode === "week" ? "primary" : "secondary"} onClick={() => setTrendMode("week")}>
                Weekly
              </Button>
            </div>
          </div>
        </Card>
        <Card>
          <label className="text-sm font-medium text-stone-700">
            Start date
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm"
            />
          </label>
        </Card>
        <Card>
          <label className="text-sm font-medium text-stone-700">
            End date
            <input
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm"
            />
          </label>
        </Card>
      </div>

      <FuelTrendChart
        data={trendData}
        title={trendMode === "day" ? "Daily fuel trend" : "Weekly fuel trend"}
        description={
          trendMode === "day"
            ? "Refill volume and cost grouped per day."
            : "Refill volume and cost grouped per week."
        }
      />

      {filteredFuelLogs.length === 0 ? (
        <EmptyState
          title="No fuel entries in this filter"
          description="Try widening the date range or add the first refill entry for this motorcycle."
        />
      ) : (
        <div className="space-y-4">
          {filteredFuelLogs.map((log) => (
            <Card key={log.id}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-2">
                  <div>
                    <h3 className="text-lg font-semibold text-stone-950">{formatNumber(log.liters)} L</h3>
                    <p className="text-sm text-stone-500">
                      {formatDate(log.date)} at {formatNumber(log.odometerKm)} km
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-stone-500">
                    <span className="rounded-full bg-stone-100 px-3 py-1">{formatCurrency(log.totalCost)}</span>
                    <span className="rounded-full bg-stone-100 px-3 py-1">{formatCurrency(log.pricePerLiter)} / L</span>
                    {log.fullTank ? (
                      <span className="rounded-full bg-brand-50 px-3 py-1 text-brand-700">Full tank</span>
                    ) : (
                      <span className="rounded-full bg-stone-100 px-3 py-1">Partial refill</span>
                    )}
                  </div>
                  {log.notes ? <p className="text-sm text-stone-600">{log.notes}</p> : null}
                </div>

                <div className="flex gap-2">
                  <Link to={`/fuel-log/${log.id}/edit`}>
                    <Button variant="secondary">Edit</Button>
                  </Link>
                  <Button variant="ghost" className="text-rose-600" onClick={() => void deleteFuelLog(log.id)}>
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
