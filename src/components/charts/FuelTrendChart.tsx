import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card } from "@/components/ui/Card";
import type { FuelTrendPoint } from "@/types/domain";
import { formatCurrency, formatNumber } from "@/utils/format";

export const FuelTrendChart = ({
  data,
  title = "Fuel trend",
  description = "Liters and spending over time.",
}: {
  data: FuelTrendPoint[];
  title?: string;
  description?: string;
}) => (
  <Card>
    <div className="mb-4">
      <h3 className="text-lg font-semibold text-stone-950">{title}</h3>
      <p className="text-sm text-stone-500">{description}</p>
    </div>
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data}>
          <CartesianGrid stroke="#e7e5e4" strokeDasharray="4 4" />
          <XAxis dataKey="bucketLabel" />
          <YAxis
            yAxisId="liters"
            tickFormatter={(value: number) => `${formatNumber(value)} L`}
            width={70}
          />
          <YAxis
            yAxisId="cost"
            orientation="right"
            tickFormatter={(value: number) => formatCurrency(value)}
            width={88}
          />
          <Tooltip
            formatter={(value: number, name: string, item) => {
              if (name === "Liters") {
                return [`${formatNumber(value)} L`, name];
              }

              if (name === "Total cost") {
                return [formatCurrency(value), name];
              }

              return [value, name];
            }}
            labelFormatter={(label: string, payload) => {
              const distanceKm = payload?.[0]?.payload?.distanceKm;
              return distanceKm
                ? `${label} • ${formatNumber(distanceKm)} km tracked`
                : `${label} • distance unavailable`;
            }}
          />
          <Legend />
          <Bar yAxisId="liters" dataKey="liters" name="Liters" fill="#416f47" radius={[10, 10, 0, 0]} />
          <Line
            yAxisId="cost"
            type="monotone"
            dataKey="totalCost"
            name="Total cost"
            stroke="#c08457"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  </Card>
);
