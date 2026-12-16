import { NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { planLetter } from "@/lib/assistant.server";
import { spend, untilTomorrow } from "@/lib/budget.server";
import { LANGS } from "@/lib/model";
import { connectionOf, limited } from "@/lib/ratelimit.server";

export const maxDuration = 60;

const Body = z.object({
  text: z.string().trim().min(8).max(2000),
  today: z.string().max(40), // the person's own date, e.g. "Tuesday 2026-10-06", to resolve "this Saturday"
  lang: z.enum(LANGS).default("en"), // the language they see the app in
});

/** Describe the occasion → a letter ready to edit (not published; the app opens it as a draft). */
export async function POST(req: Request) {
  if (limited(req, "assistant", 10, 60 * 60 * 1000)) return Response.json({ error: "rate" }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad" }, { status: 400 });
  const spent = await spend("text", connectionOf(req));
  if (!spent) return Response.json({ error: "today" }, { status: 429, headers: { "retry-after": String(untilTomorrow()) } });
  try {
    return Response.json(await planLetter(parsed.data.text, parsed.data.today, parsed.data.lang));
  } catch (e) {
    console.error("assistant failed", e);
    if (!NoObjectGeneratedError.isInstance(e)) await spent.back(); // an answer we can't read was paid for all the same
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
