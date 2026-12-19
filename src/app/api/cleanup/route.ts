import { clean } from "@/lib/cleanup.server";

/**
 * Called every hour by Vercel Schedules (vercel.json). It has no secret because it needs none: it says nothing, and
 * it only does what was already due, once every ten minutes at most, whoever asks.
 */
export async function POST() {
  const done = await clean();
  return new Response(null, { status: done?.failed ? 500 : 204 });
}
