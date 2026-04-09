import { z } from "zod";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FieldWrapper, Input, Textarea } from "@/components/ui/Field";
import type { FuelLog, FuelLogFormValues } from "@/types/domain";
import { toDateInputValue } from "@/utils/date";
import { formatCurrency, formatNumber } from "@/utils/format";

const fuelLogSchema = z.object({
  date: z.string().min(1, "Date is required"),
  odometerKm: z.coerce.number().min(0, "Odometer must be non-negative"),
  liters: z.coerce.number().positive("Liters must be greater than zero"),
  totalCost: z.coerce.number().min(0, "Total cost must be non-negative"),
  fullTank: z.boolean(),
  notes: z.string().optional(),
});

export const FuelLogForm = ({
  fuelLog,
  onSubmit,
  isSaving,
}: {
  fuelLog?: FuelLog;
  onSubmit: (values: FuelLogFormValues) => Promise<void>;
  isSaving?: boolean;
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<FuelLogFormValues>({
    resolver: zodResolver(fuelLogSchema),
    defaultValues: {
      date: toDateInputValue(fuelLog?.date),
      odometerKm: fuelLog?.odometerKm ?? 0,
      liters: fuelLog?.liters ?? 0,
      totalCost: fuelLog?.totalCost ?? 0,
      fullTank: fuelLog?.fullTank ?? true,
      notes: fuelLog?.notes ?? "",
    },
  });

  const liters = watch("liters");
  const totalCost = watch("totalCost");

  const pricePerLiter = useMemo(() => {
    if (!liters || liters <= 0) {
      return null;
    }

    return totalCost / liters;
  }, [liters, totalCost]);

  return (
    <form onSubmit={handleSubmit((values) => onSubmit(values))} className="space-y-6">
      <Card className="grid gap-4 md:grid-cols-2">
        <FieldWrapper label="Fuel date" error={errors.date?.message}>
          <Input type="date" {...register("date")} />
        </FieldWrapper>
        <FieldWrapper label="Odometer (km)" error={errors.odometerKm?.message}>
          <Input type="number" {...register("odometerKm", { valueAsNumber: true })} />
        </FieldWrapper>
        <FieldWrapper label="Liters" error={errors.liters?.message}>
          <Input type="number" step="0.01" {...register("liters", { valueAsNumber: true })} />
        </FieldWrapper>
        <FieldWrapper label="Total cost" error={errors.totalCost?.message}>
          <Input type="number" step="100" {...register("totalCost", { valueAsNumber: true })} />
        </FieldWrapper>
        <div className="rounded-3xl border border-stone-200 bg-stone-50 p-4">
          <p className="text-sm font-medium text-stone-700">Derived price per liter</p>
          <p className="mt-2 text-xl font-semibold text-stone-950">
            {pricePerLiter ? `${formatCurrency(pricePerLiter)} / L` : "Fill liters and total cost"}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {pricePerLiter ? `${formatNumber(Math.round(pricePerLiter))} IDR per liter` : "Calculated automatically from the form values."}
          </p>
        </div>
        <label className="flex items-center gap-3 rounded-3xl border border-stone-200 bg-stone-50 px-4 py-4 text-sm font-medium text-stone-700">
          <input type="checkbox" className="h-4 w-4 accent-brand-700" {...register("fullTank")} />
          <span>
            <span className="block text-stone-900">Full tank refill</span>
            <span className="text-xs text-stone-500">
              Mark full tank events to improve km/l estimation accuracy.
            </span>
          </span>
        </label>
        <div className="md:col-span-2">
          <FieldWrapper label="Notes" error={errors.notes?.message}>
            <Textarea {...register("notes")} placeholder="Optional note about route, fuel station, or traffic pattern" />
          </FieldWrapper>
        </div>
      </Card>

      <Button type="submit" disabled={isSaving}>
        {isSaving ? "Saving..." : fuelLog ? "Update fuel log" : "Save fuel log"}
      </Button>
    </form>
  );
};
