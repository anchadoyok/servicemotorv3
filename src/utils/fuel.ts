import {
  endOfMonth,
  endOfWeek,
  format,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import type {
  FuelDashboardSummary,
  FuelLog,
  FuelSummary,
  FuelTrendPoint,
  OdometerRecord,
  ServiceLog,
} from "@/types/domain";

interface DistancePoint {
  date: string;
  odometer: number;
}

const sortByDateAndOdometer = <T extends { date: string; odometer: number }>(items: T[]) =>
  [...items].sort((left, right) => {
    if (left.date === right.date) {
      return left.odometer - right.odometer;
    }

    return left.date.localeCompare(right.date);
  });

const toDistancePoints = (
  fuelLogs: FuelLog[],
  odometerRecords: OdometerRecord[],
  serviceLogs: ServiceLog[],
): DistancePoint[] =>
  sortByDateAndOdometer([
    ...fuelLogs.map((log) => ({ date: log.date, odometer: log.odometerKm })),
    ...odometerRecords.map((record) => ({ date: record.recordedAt, odometer: record.odometer })),
    ...serviceLogs.map((log) => ({ date: log.serviceDate, odometer: log.odometer })),
  ]);

export const getPricePerLiter = (liters: number, totalCost: number) =>
  liters > 0 ? totalCost / liters : 0;

export const getDistanceForRange = (
  fuelLogs: FuelLog[],
  odometerRecords: OdometerRecord[],
  serviceLogs: ServiceLog[],
  startDate: string,
  endDate: string,
) => {
  const points = toDistancePoints(fuelLogs, odometerRecords, serviceLogs);
  const endPoint = [...points].reverse().find((point) => point.date <= endDate);
  const anchorBeforeStart = [...points].reverse().find((point) => point.date < startDate);
  const firstInRange = points.find((point) => point.date >= startDate && point.date <= endDate);
  const startPoint = anchorBeforeStart ?? firstInRange;

  if (!startPoint || !endPoint) {
    return null;
  }

  const distance = endPoint.odometer - startPoint.odometer;
  return distance > 0 ? distance : null;
};

const getFullTankEfficiency = (fuelLogs: FuelLog[]) => {
  const sorted = sortByDateAndOdometer(fuelLogs.map((log) => ({ ...log, odometer: log.odometerKm })));
  const fullTankIndexes = sorted
    .map((log, index) => (log.fullTank ? index : -1))
    .filter((index) => index >= 0);

  let totalDistance = 0;
  let totalLiters = 0;

  for (let index = 0; index < fullTankIndexes.length - 1; index += 1) {
    const startIndex = fullTankIndexes[index];
    const endIndex = fullTankIndexes[index + 1];
    const segmentLogs = sorted.slice(startIndex + 1, endIndex + 1);
    const segmentDistance = sorted[endIndex].odometerKm - sorted[startIndex].odometerKm;
    const segmentLiters = segmentLogs.reduce((sum, log) => sum + log.liters, 0);

    if (segmentDistance > 0 && segmentLiters > 0) {
      totalDistance += segmentDistance;
      totalLiters += segmentLiters;
    }
  }

  if (totalDistance <= 0 || totalLiters <= 0) {
    return null;
  }

  return totalDistance / totalLiters;
};

export const getFuelSummary = (
  fuelLogs: FuelLog[],
  odometerRecords: OdometerRecord[],
  serviceLogs: ServiceLog[],
): FuelSummary => {
  if (fuelLogs.length === 0) {
    return {
      logCount: 0,
      totalLiters: 0,
      totalCost: 0,
      totalDistanceKm: null,
      avgKmPerLiter: null,
      costPerKm: null,
    };
  }

  const sortedLogs = sortByDateAndOdometer(
    fuelLogs.map((log) => ({ ...log, odometer: log.odometerKm })),
  );
  const totalLiters = sortedLogs.reduce((sum, log) => sum + log.liters, 0);
  const totalCost = sortedLogs.reduce((sum, log) => sum + log.totalCost, 0);
  const totalDistanceKm = getDistanceForRange(
    fuelLogs,
    odometerRecords,
    serviceLogs,
    sortedLogs[0].date,
    sortedLogs[sortedLogs.length - 1].date,
  );
  const weightedFullTankEfficiency = getFullTankEfficiency(fuelLogs);
  const avgKmPerLiter =
    weightedFullTankEfficiency ??
    (totalDistanceKm && totalLiters > 0 ? totalDistanceKm / totalLiters : null);
  const costPerKm = totalDistanceKm && totalDistanceKm > 0 ? totalCost / totalDistanceKm : null;

  return {
    logCount: fuelLogs.length,
    totalLiters,
    totalCost,
    totalDistanceKm,
    avgKmPerLiter,
    costPerKm,
  };
};

export const getFuelDashboardSummary = (
  fuelLogs: FuelLog[],
  odometerRecords: OdometerRecord[],
  serviceLogs: ServiceLog[],
  now = new Date(),
): FuelDashboardSummary => {
  const monthStart = format(startOfMonth(now), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(now), "yyyy-MM-dd");
  const todayKey = format(startOfDay(now), "yyyy-MM-dd");
  const weekStart = format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");

  const monthLogs = fuelLogs.filter((log) => log.date >= monthStart && log.date <= monthEnd);
  const todayLogs = fuelLogs.filter((log) => log.date === todayKey);
  const weekLogs = fuelLogs.filter((log) => log.date >= weekStart && log.date <= weekEnd);

  return {
    month: getFuelSummary(monthLogs, odometerRecords, serviceLogs),
    todayLiters: todayLogs.reduce((sum, log) => sum + log.liters, 0),
    weekLiters: weekLogs.reduce((sum, log) => sum + log.liters, 0),
    todayCost: todayLogs.reduce((sum, log) => sum + log.totalCost, 0),
    weekCost: weekLogs.reduce((sum, log) => sum + log.totalCost, 0),
  };
};

export const buildFuelTrendPoints = (
  fuelLogs: FuelLog[],
  odometerRecords: OdometerRecord[],
  serviceLogs: ServiceLog[],
  mode: "day" | "week" = "day",
): FuelTrendPoint[] => {
  const grouped = new Map<string, FuelTrendPoint>();

  fuelLogs.forEach((log) => {
    const parsed = parseISO(log.date);
    const bucketStart = mode === "week" ? startOfWeek(parsed, { weekStartsOn: 1 }) : startOfDay(parsed);
    const bucketEnd = mode === "week" ? endOfWeek(parsed, { weekStartsOn: 1 }) : startOfDay(parsed);
    const bucketKey = format(bucketStart, "yyyy-MM-dd");
    const bucketLabel = mode === "week" ? format(bucketStart, "dd MMM") : format(parsed, "dd MMM");
    const current = grouped.get(bucketKey) ?? {
      bucketKey,
      bucketLabel,
      liters: 0,
      totalCost: 0,
      distanceKm: null,
    };

    current.liters += log.liters;
    current.totalCost += log.totalCost;
    current.distanceKm = getDistanceForRange(
      fuelLogs,
      odometerRecords,
      serviceLogs,
      format(bucketStart, "yyyy-MM-dd"),
      format(bucketEnd, "yyyy-MM-dd"),
    );
    grouped.set(bucketKey, current);
  });

  return Array.from(grouped.values()).sort((left, right) => left.bucketKey.localeCompare(right.bucketKey));
};

export const filterFuelLogsByDateRange = (
  fuelLogs: FuelLog[],
  startDate?: string,
  endDate?: string,
) =>
  fuelLogs.filter((log) => {
    const parsed = parseISO(log.date);

    if (startDate && endDate) {
      return isWithinInterval(parsed, {
        start: parseISO(startDate),
        end: parseISO(endDate),
      });
    }

    if (startDate && log.date < startDate) {
      return false;
    }

    if (endDate && log.date > endDate) {
      return false;
    }

    return true;
  });
