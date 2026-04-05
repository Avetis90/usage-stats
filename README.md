# Usage Stats Dashboard

An AI assistant usage tracking dashboard. Users send messages that consume "turns". Each turn goes through a `reserved → committed` lifecycle. This app provides a stats API endpoint and a UI to visualize daily usage.

## Stack

- **Next.js 16** (App Router), React 19, TypeScript (strict), Tailwind CSS v4
- **Prisma 7** with PostgreSQL (via `@prisma/adapter-pg`)
- **jose** for JWT auth
- **Recharts** for the bar chart

## Prerequisites

- Node.js 20+
- PostgreSQL instance (local or remote)

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/usage_stats
JWT_SECRET=some-long-random-secret
DEMO_TOKEN=   # fill in after step 4
```

### 3. Run the migration

```bash
npx prisma migrate dev --name init
```

### 4. Seed demo data

```bash
npm run seed
```

This creates 3 demo users (starter / pro / executive) and seeds 30 days of usage events for Alice. It prints a test JWT for Alice — copy it into `DEMO_TOKEN` in `.env.local`.

### 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the dashboard.

---

## API

### `GET /api/usage/stats?days=7`

Returns usage statistics for the authenticated user.

**Auth:** `Authorization: Bearer <token>`

**Query params:**

| Param | Default | Range | Description |
|-------|---------|-------|-------------|
| `days` | `7` | 1–90 | Number of days to include (ending today) |

**Example:**

```bash
# Get a token
npm run generate-token -- 1

# Call the API
curl "http://localhost:3000/api/usage/stats?days=7" \
  -H "Authorization: Bearer <token>"
```

**Response shape:**

```json
{
  "plan": "starter",
  "daily_limit": 30,
  "period": { "from": "2026-03-30", "to": "2026-04-06" },
  "days": [
    { "date": "2026-04-06", "committed": 8, "reserved": 3, "limit": 30, "utilization": 0.27 }
  ],
  "summary": {
    "total_committed": 87,
    "avg_daily": 12.4,
    "peak_day": { "date": "2026-04-02", "count": 24 },
    "current_streak": 5
  }
}
```

**Errors:**

| Status | Condition |
|--------|-----------|
| `401` | Missing, invalid, or expired token |
| `400` | `days` is not an integer in [1, 90] |

Error shape: `{ "error": "message" }`

---

## Caching

The stats endpoint uses `daily_usage_cache` to avoid scanning `daily_usage_events` on every request:

- **Past days**: once computed, the cache row is treated as immutable and reused indefinitely.
- **Today**: the cache row expires after 5 minutes.
- **Cache miss / stale**: queries raw events, then writes the result via an upsert. The `@@unique([user_id, date_key])` constraint makes concurrent upserts safe.

---

## Generating tokens

```bash
# Token for user ID 1 (30-day expiry)
npm run generate-token -- 1
```

---

## Assumptions

- **Auth is token-only**: no sign-up/sign-in UI. Tokens are issued via CLI scripts for demo purposes. In production you'd integrate with an identity provider or add a login endpoint.
- **`date_key` is in server timezone**: events use `new Date().toISOString().slice(0, 10)` (UTC). If users span timezones, `date_key` should be derived from the user's local time instead.
- **Reserved count reflects server-time staleness**: a reservation is "active" if `reserved_at > now() - 15 min`. This is consistent across all callers because staleness is evaluated at query time, not stored.
- **No pagination on the `days` array**: max 90 entries, which is small enough to return in one response.

## What I'd do differently with more time

- **Real auth flow**: integrate NextAuth or a dedicated identity service instead of hand-rolled JWTs.
- **Background cache warm-up**: a cron job or queue worker that pre-computes cache rows for active users so the first request after a cold start is fast.
- **Timezone-aware `date_key`**: store the user's timezone and derive `date_key` relative to it.
- **Tests**: unit tests for the summary computation logic and integration tests for the API route using a test database.
- **Optimistic cache batching**: instead of N individual `findUnique` calls (one per day), fetch all cache rows for the range in a single query, then only raw-query the stale/missing ones. This would reduce latency for large `days` values.
