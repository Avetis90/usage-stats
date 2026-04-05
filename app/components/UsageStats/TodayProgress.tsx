import { type DayStats } from "@/types/api";

interface Props {
  today: DayStats;
}

export function TodayProgress({ today }: Props) {
  const { committed, reserved, limit } = today;
  const total = committed + reserved;
  const committedPct = limit > 0 ? Math.min((committed / limit) * 100, 100) : 0;
  const reservedPct =
    limit > 0 ? Math.min((reserved / limit) * 100, 100 - committedPct) : 0;
  const isWarning = today.utilization >= 0.8;

  return (
    <div
      className={`rounded-xl border p-4 ${
        isWarning
          ? "border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950"
          : "border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800"
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Today&apos;s Usage
        </p>
        <p
          className={`text-sm font-semibold ${
            isWarning
              ? "text-amber-700 dark:text-amber-400"
              : "text-zinc-700 dark:text-zinc-300"
          }`}
        >
          {committed}
          {reserved > 0 && (
            <span className="font-normal text-zinc-400"> +{reserved} reserved</span>
          )}{" "}
          / {limit}
        </p>
      </div>

      {/* Segmented progress bar */}
      <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-700">
        <div className="flex h-full">
          <div
            className="h-full bg-blue-500 transition-all"
            style={{ width: `${committedPct}%` }}
          />
          <div
            className="h-full bg-amber-400 transition-all"
            style={{ width: `${reservedPct}%` }}
          />
        </div>
      </div>

      <div className="mt-2 flex gap-4 text-xs text-zinc-500 dark:text-zinc-400">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-blue-500" />
          Committed ({committedPct.toFixed(0)}%)
        </span>
        {reserved > 0 && (
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
            Reserved
          </span>
        )}
        {limit - total > 0 && (
          <span className="ml-auto">
            {limit - total} remaining
          </span>
        )}
      </div>
    </div>
  );
}
