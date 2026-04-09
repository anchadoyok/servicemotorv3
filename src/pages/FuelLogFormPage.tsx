import { useNavigate, useParams } from "react-router-dom";

import { FuelLogForm } from "@/components/forms/FuelLogForm";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAppData } from "@/hooks/useAppData";

export const FuelLogFormPage = () => {
  const navigate = useNavigate();
  const { fuelLogId } = useParams();
  const { selectedMotorcycle, selectedFuelLogs, createFuelLog, updateFuelLog, isSaving } = useAppData();
  const fuelLog = selectedFuelLogs.find((item) => item.id === fuelLogId);

  if (!selectedMotorcycle) {
    return (
      <EmptyState
        title="Select a motorcycle"
        description="Pick the target motorcycle before adding or editing a fuel entry."
      />
    );
  }

  if (selectedMotorcycle.fuelType === "listrik") {
    return (
      <EmptyState
        title="Fuel log is not needed"
        description="This motorcycle uses electric power, so fuel tracking is intentionally disabled for it."
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={fuelLog ? "Edit fuel log" : "Add fuel log"}
        description="Capture refill volume, cost, and odometer so fuel spending and efficiency trends stay aligned with distance."
      />
      <FuelLogForm
        fuelLog={fuelLog}
        isSaving={isSaving}
        onSubmit={async (values) => {
          if (fuelLog) {
            await updateFuelLog(fuelLog.id, values);
          } else {
            await createFuelLog(values);
          }
          navigate("/fuel-log");
        }}
      />
    </div>
  );
};
