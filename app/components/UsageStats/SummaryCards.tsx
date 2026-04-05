import { type Summary } from "@/types/api";

interface Props {
  summary: Summary;
  plan: string;
}

export function SummaryCards({ summary, plan }: Props) {
  const cards = [
    { label: "Plan", value: plan.charAt(0).toUpperCase() + plan.slice(1) },
    { label: "Total Committed", value: summary.total_committed.toString() },
    { label: "Avg Daily", value: summary.avg_daily.toFixed(1) },
    {
      label: "Peak Day",
      value: `${summary.peak_day.count}`,
      sub: summary.peak_day.date,
    },
    {
      label: "Current Streak",
      value: `${summary.current_streak}`,
      sub: "days",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800"
        >
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {card.label}
          </p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
            {card.value}
          </p>
          {card.sub && (
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              {card.sub}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
