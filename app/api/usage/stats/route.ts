import { type NextRequest } from "next/server";
import { AuthError, verifyToken } from "@/lib/auth";
import { PLAN_LIMITS } from "@/lib/plan-limits";
import prisma from "@/lib/db";
import { type DayStats } from "@/types/api";

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes — only applies to today's row
const STALE_RESERVATION_MS = 15 * 60 * 1000; // 15 minutes

function err(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

function buildDateRange(days: number): string[] {
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    keys.push(d.toISOString().slice(0, 10));
  }
  return keys;
}

async function queryRawDayStats(
  userId: number,
  dateKey: string
): Promise<{ committed: number; reserved: number }> {
  const staleThreshold = new Date(Date.now() - STALE_RESERVATION_MS);

  const [committed, reserved] = await Promise.all([
    prisma.daily_usage_events.count({
      where: { user_id: userId, date_key: dateKey, status: "committed" },
    }),
    prisma.daily_usage_events.count({
      where: {
        user_id: userId,
        date_key: dateKey,
        status: "reserved",
        reserved_at: { gt: staleThreshold },
      },
    }),
  ]);

  return { committed, reserved };
}

/**
 * Returns precomputed stats from cache if available and fresh.
 * Falls back to querying raw events and writes the result to cache.
 *
 * Cache staleness rules:
 * - Past days: immutable once written — cache hit always wins.
 * - Today: cache expires after CACHE_TTL_MS (5 min) to reflect recent events.
 */
async function getOrComputeDayStats(
  userId: number,
  dateKey: string,
  today: string
): Promise<{ committed: number; reserved: number }> {
  const cached = await prisma.daily_usage_cache.findUnique({
    where: { user_id_date_key: { user_id: userId, date_key: dateKey } },
  });

  if (cached) {
    const isPastDay = dateKey < today;
    const isStale =
      !isPastDay && Date.now() - cached.computed_at.getTime() > CACHE_TTL_MS;

    if (!isStale) {
      return { committed: cached.committed, reserved: cached.reserved };
    }
  }

  // Cache miss or stale — query raw events and update cache
  const stats = await queryRawDayStats(userId, dateKey);

  await prisma.daily_usage_cache.upsert({
    where: { user_id_date_key: { user_id: userId, date_key: dateKey } },
    create: {
      user_id: userId,
      date_key: dateKey,
      committed: stats.committed,
      reserved: stats.reserved,
    },
    update: {
      committed: stats.committed,
      reserved: stats.reserved,
      computed_at: new Date(),
    },
  });

  return stats;
}

export async function GET(request: NextRequest): Promise<Response> {
  // 1. Authenticate
  let userId: number;
  try {
    ({ userId } = await verifyToken(request));
  } catch (e) {
    if (e instanceof AuthError) return err(e.status, e.message);
    return err(401, "Unauthorized");
  }

  // 2. Validate ?days param
  const daysParam = request.nextUrl.searchParams.get("days") ?? "7";
  const days = parseInt(daysParam, 10);
  if (isNaN(days) || days < 1 || days > 90) {
    return err(400, "days must be an integer between 1 and 90");
  }

  // 3. Load user
  const user = await prisma.users.findUnique({ where: { id: userId } });
  if (!user) return err(401, "User not found");

  const dailyLimit = PLAN_LIMITS[user.plan_tier] ?? 30;

  // 4. Build date range and fetch stats (via cache with raw-query fallback)
  const today = new Date().toISOString().slice(0, 10);
  const dateKeys = buildDateRange(days);
  const rawStats = await Promise.all(
    dateKeys.map((dateKey) => getOrComputeDayStats(userId, dateKey, today))
  );

  // 5. Assemble per-day stats
  const daysData: DayStats[] = rawStats.map((s, i) => ({
    date: dateKeys[i],
    committed: s.committed,
    reserved: s.reserved,
    limit: dailyLimit,
    utilization:
      dailyLimit > 0
        ? Math.round((s.committed / dailyLimit) * 100) / 100
        : 0,
  }));

  // 6. Compute summary
  const totalCommitted = daysData.reduce((sum, d) => sum + d.committed, 0);
  const avgDaily = Math.round((totalCommitted / days) * 10) / 10;
  const peakDay = daysData.reduce(
    (max, d) => (d.committed > max.committed ? d : max),
    daysData[0]
  );

  // Streak: consecutive days ending at the last day in range with committed > 0
  let currentStreak = 0;
  for (let i = daysData.length - 1; i >= 0; i--) {
    if (daysData[i].committed > 0) currentStreak++;
    else break;
  }

  return Response.json({
    plan: user.plan_tier,
    daily_limit: dailyLimit,
    period: { from: dateKeys[0], to: dateKeys[dateKeys.length - 1] },
    days: daysData,
    summary: {
      total_committed: totalCommitted,
      avg_daily: avgDaily,
      peak_day: { date: peakDay.date, count: peakDay.committed },
      current_streak: currentStreak,
    },
  });
}
