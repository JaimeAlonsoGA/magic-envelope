import "server-only";

/**
 * Best-effort, per-instance sliding window. Good enough to stop accidental
 * hammering; pair with a Vercel Firewall rate-limit rule in production.
 */
const hits = new Map<string, number[]>();

/** Who is asking. Vercel sets this header itself, so a visitor can't choose it. */
export const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

export function limited(req: Request, bucket: string, max: number, windowMs: number) {
  const key = `${bucket}:${ipOf(req)}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return true;
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}
