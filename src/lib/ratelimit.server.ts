import "server-only";

/**
 * Best-effort, per-instance sliding window. Good enough to stop accidental
 * hammering; pair with a Vercel Firewall rate-limit rule in production.
 */
const hits = new Map<string, number[]>();

/** Who is asking. Vercel sets this header itself, so a visitor can't choose it. */
export const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

/** A connection, for what is counted longer than a moment: in IPv6 a home has a whole /64 of addresses. */
export const connectionOf = (req: Request) => block(ipOf(req), 4);
/** The network around it: what a provider gives a customer in IPv6 (a /48) holds 65,536 of those. In IPv4, the same address. */
export const networkOf = (req: Request) => block(ipOf(req), 3);

function block(ip: string, groups: number) {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail] = ip.split("::"), left = head ? head.split(":") : [], right = tail ? tail.split(":") : [];
  const all = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return all.slice(0, groups).map((g) => g.replace(/^0+(?=.)/, "").toLowerCase()).join(":");
}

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
