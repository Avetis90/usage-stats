"use client";

import { useEffect, useState } from "react";
import { type StatsResponse } from "@/types/api";
import { SummaryCards } from "./SummaryCards";
import { TodayProgress } from "./TodayProgress";
import { DailyChart } from "./DailyChart";

interface Props {
  token: string;
  days?: number;
}

export function UsageStats({ token, days = 7 }: Props) {
  const [data, setData] = useState<StatsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setError("No authorization token provided. Set DEMO_TOKEN in .env.local.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    fetch(`/api/usage/stats?days=${days}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) {
          throw new Error((body as { error: string }).error ?? "Request failed");
        }
        setData(body as StatsResponse);
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : "Unknown error");
      })
      .finally(() => setLoading(false));
  }, [token, days]);

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
        <p className="font-medium">Error</p>
        <p className="mt-1 text-sm">{error}</p>
      </div>
    );
  }

  if (!data) return null;

  const today = data.days[data.days.length - 1];

  return (
    <div className="space-y-4">
      <SummaryCards summary={data.summary} plan={data.plan} />
      <TodayProgress today={today} />
      <DailyChart days={data.days} dailyLimit={data.daily_limit} />
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-20 rounded-xl bg-zinc-200 dark:bg-zinc-700"
          />
        ))}
      </div>
      <div className="h-16 rounded-xl bg-zinc-200 dark:bg-zinc-700" />
      <div className="h-72 rounded-xl bg-zinc-200 dark:bg-zinc-700" />
    </div>
  );
}
