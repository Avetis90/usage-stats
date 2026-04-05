import { UsageStats } from "@/app/components/UsageStats";

export default function Home() {
  // DEMO_TOKEN is set in .env.local for local dev.
  // Run `npm run seed` to get a token printed, or `npm run generate-token -- <userId>`.
  const token = process.env.DEMO_TOKEN ?? "";

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white px-6 py-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          API Usage Dashboard
        </h1>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-8">
        <UsageStats token={token} days={30} />
      </main>
    </div>
  );
}
