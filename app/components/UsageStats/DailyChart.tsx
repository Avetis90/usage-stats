"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { type DayStats } from "@/types/api";

interface Props {
  days: DayStats[];
  dailyLimit: number;
}

function formatDate(dateKey: string): string {
  const [, month, day] = dateKey.split("-");
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${months[parseInt(month, 10) - 1]} ${parseInt(day, 10)}`;
}

export function DailyChart({ days, dailyLimit }: Props) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
      <p className="mb-4 text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Daily Usage
      </p>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={days} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            tick={{ fontSize: 11, fill: "#71717a" }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#71717a" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            formatter={(value, name) => [
              value,
              name === "committed" ? "Committed" : "Reserved",
            ]}
            labelFormatter={(label) =>
              typeof label === "string" ? formatDate(label) : String(label)
            }
            contentStyle={{
              borderRadius: "8px",
              border: "1px solid #e4e4e7",
              fontSize: "12px",
            }}
          />
          <ReferenceLine
            y={dailyLimit}
            stroke="#ef4444"
            strokeDasharray="4 4"
            label={{ value: `Limit ${dailyLimit}`, position: "right", fontSize: 11, fill: "#ef4444" }}
          />
          <Bar dataKey="committed" stackId="a" fill="#3b82f6" radius={[0, 0, 0, 0]} name="committed" />
          <Bar dataKey="reserved" stackId="a" fill="#f59e0b" radius={[3, 3, 0, 0]} name="reserved" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
