import { after } from "next/server";
import { z } from "zod";
import { reportLetter } from "@/lib/email/reports.server";
import { connectionMark } from "@/lib/email/secret.server";
import { tellReport } from "@/lib/email/sending.server";
import { connectionOf, limited } from "@/lib/ratelimit.server";
import { exists } from "@/lib/store.server";

const Body = z.object({ id: z.string().regex(/^[\w-]{6,32}$/) });

/** Somebody says a letter shouldn't be here. It only asks us to look at it: nothing changes for its host or its guests. */
export async function POST(req: Request) {
  if (limited(req, "letter-report", 10, 60 * 60 * 1000)) return new Response(null, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return new Response(null, { status: 400 });
  const { id } = body.data;
  if (await exists(id)) {
    const many = await reportLetter(id, connectionMark(`report:${id}`, connectionOf(req)));
    if (many) after(() => tellReport(id, many).catch((e) => console.error("report: not told", (e as Error)?.name)));
  }
  return new Response(null, { status: 204 }); // the same whether the letter exists or not
}
