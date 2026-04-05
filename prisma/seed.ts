/**
 * Seeds the database with demo data and prints a test JWT for user ID 1.
 * Run: npm run seed
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client";
import { SignJWT } from "jose";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function generateToken(userId: number): Promise<string> {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");

  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(new TextEncoder().encode(secret));
}

function randomUuid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function dateKeyDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

async function main() {
  console.log("Seeding database...");

  // Create demo users
  const users = await Promise.all([
    prisma.users.upsert({
      where: { email: "alice@example.com" },
      update: {},
      create: { email: "alice@example.com", name: "Alice", plan_tier: "starter" },
    }),
    prisma.users.upsert({
      where: { email: "bob@example.com" },
      update: {},
      create: { email: "bob@example.com", name: "Bob", plan_tier: "pro" },
    }),
    prisma.users.upsert({
      where: { email: "carol@example.com" },
      update: {},
      create: { email: "carol@example.com", name: "Carol", plan_tier: "executive" },
    }),
  ]);

  console.log(`Created ${users.length} users`);

  const alice = users[0];

  // Generate 30 days of usage events for Alice (starter plan, limit 30)
  const events: {
    user_id: number;
    date_key: string;
    request_id: string;
    status: string;
    reserved_at: Date;
    committed_at: Date | null;
  }[] = [];

  for (let daysAgo = 29; daysAgo >= 1; daysAgo--) {
    const dateKey = dateKeyDaysAgo(daysAgo);
    // Vary committed count: heavier usage in the last 14 days
    const committedCount = daysAgo <= 14
      ? Math.floor(Math.random() * 20) + 5   // 5–24
      : Math.floor(Math.random() * 10);       // 0–9

    for (let i = 0; i < committedCount; i++) {
      const reservedAt = new Date(`${dateKey}T${String(Math.floor(Math.random() * 23)).padStart(2, "0")}:00:00Z`);
      events.push({
        user_id: alice.id,
        date_key: dateKey,
        request_id: randomUuid(),
        status: "committed",
        reserved_at: reservedAt,
        committed_at: new Date(reservedAt.getTime() + 5000),
      });
    }
  }

  // Add a few active reservations for today
  const todayKey = dateKeyDaysAgo(0);
  for (let i = 0; i < 3; i++) {
    events.push({
      user_id: alice.id,
      date_key: todayKey,
      request_id: randomUuid(),
      status: "reserved",
      reserved_at: new Date(Date.now() - i * 60_000), // within last 3 minutes
      committed_at: null,
    });
  }
  // A few committed for today too
  for (let i = 0; i < 8; i++) {
    const reservedAt = new Date(Date.now() - (30 + i) * 60_000);
    events.push({
      user_id: alice.id,
      date_key: todayKey,
      request_id: randomUuid(),
      status: "committed",
      reserved_at: reservedAt,
      committed_at: new Date(reservedAt.getTime() + 5000),
    });
  }

  // Clear existing events for Alice and re-seed
  await prisma.daily_usage_events.deleteMany({ where: { user_id: alice.id } });
  await prisma.daily_usage_cache.deleteMany({ where: { user_id: alice.id } });
  await prisma.daily_usage_events.createMany({ data: events });

  console.log(`Created ${events.length} usage events for Alice`);

  const token = await generateToken(alice.id);
  console.log("\n✅ Seeding complete!");
  console.log(`\nTest JWT for Alice (user ID ${alice.id}):`);
  console.log(token);
  console.log("\nExample curl:");
  console.log(
    `curl "http://localhost:3000/api/usage/stats?days=7" \\\n  -H "Authorization: Bearer ${token}"`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
