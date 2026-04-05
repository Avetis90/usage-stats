export interface DayStats {
  date: string;
  committed: number;
  reserved: number;
  limit: number;
  utilization: number;
}

export interface PeakDay {
  date: string;
  count: number;
}

export interface Summary {
  total_committed: number;
  avg_daily: number;
  peak_day: PeakDay;
  current_streak: number;
}

export interface StatsResponse {
  plan: string;
  daily_limit: number;
  period: { from: string; to: string };
  days: DayStats[];
  summary: Summary;
}

export interface ApiError {
  error: string;
}
