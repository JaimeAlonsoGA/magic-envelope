import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/** One email to one person. `key`: the same email asked for twice leaves once. */
export type Mail = {
  key: string; to: string; from: { name: string; address: string }; replyTo?: string;
  subject: string; html: string; text: string; headers?: Record<string, string>;
  /** Come back with what happens to it later. Ids only, never a name or an address. */
  tags?: Record<string, string>;
};
/**
 * sent: the provider has it. busy: the same email is being handed over right now. bad: it won't take this
 * address. full: the provider takes no more from us today. failed: didn't leave, or we can't know; asking again with the same key is safe.
 */
export type Sent = "sent" | "busy" | "bad" | "full" | "failed";
/** This address must not be written to again. */
export type Trouble = { to: string[]; why: "bounced" | "complained"; tags: Record<string, string> };

export interface EmailProvider {
  send(mail: Mail): Promise<Sent>;
  /** What the provider reports afterwards. Null: the request isn't really from it. */
  troubles(req: Request): Promise<Trouble[] | null>;
}

const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

function resend(apiKey: string, hookSecret: string): EmailProvider {
  return {
    async send(m) {
      for (let i = 0; ; i++) {
        let r: Response;
        try {
          r = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json", "idempotency-key": m.key },
            body: JSON.stringify({
              from: `"${m.from.name}" <${m.from.address}>`, to: [m.to], reply_to: m.replyTo, subject: m.subject, html: m.html, text: m.text,
              headers: m.headers, tags: Object.entries(m.tags ?? {}).map(([name, value]) => ({ name, value })),
            }),
            signal: AbortSignal.timeout(15_000),
          });
        } catch {
          return "failed";
        }
        if (r.ok) return "sent";
        const name = ((await r.json().catch(() => null)) as { name?: string } | null)?.name ?? "";
        // the key was used for an earlier wording of this very email: that one left
        if (name === "invalid_idempotent_request") return "sent";
        if (name === "concurrent_idempotent_requests") return "busy";
        if (name === "daily_quota_exceeded" || name === "monthly_quota_exceeded") return "full";
        if ((r.status === 429 || r.status >= 500) && i < 3) { await wait(Math.min(5000, (Number(r.headers.get("retry-after")) || 2 ** i) * 1000) + Math.random() * 300); continue; }
        // never the provider's message: it can quote the address
        console.error(`email: resend ${r.status} ${name}`);
        // ours to fix, not the guest's
        return r.status === 422 && !["invalid_from_address", "missing_required_field"].includes(name) ? "bad" : "failed";
      }
    },
    async troubles(req) {
      const id = req.headers.get("svix-id") ?? "", at = req.headers.get("svix-timestamp") ?? "", body = await req.text();
      if (!id || !/^\d+$/.test(at) || Math.abs(Date.now() / 1000 - Number(at)) > 300) return null;
      const want = createHmac("sha256", Buffer.from(hookSecret.replace(/^whsec_/, ""), "base64")).update(`${id}.${at}.${body}`).digest();
      const signed = (req.headers.get("svix-signature") ?? "").split(" ").some((s) => {
        const got = Buffer.from(s.replace(/^v1,/, ""), "base64");
        return s.startsWith("v1,") && got.length === want.length && timingSafeEqual(got, want);
      });
      if (!signed) return null;
      const e = JSON.parse(body) as { type?: string; data?: { from?: string; to?: string[]; tags?: Record<string, string>; bounce?: { type?: string } } };
      // the webhook is for the whole Resend account, and other sites send with it too: what happens to their emails
      // isn't about us, so it blocks nobody here
      if (!ours(e.data?.from)) return [];
      const why = e.type === "email.complained" ? "complained"
        : e.type === "email.suppressed" || (e.type === "email.bounced" && !/^(temporary|transient)$/i.test(e.data?.bounce?.type ?? "")) ? "bounced" : null;
      return why && e.data?.to ? [{ to: e.data.to, why, tags: e.data.tags ?? {} }] : [];
    },
  };
}

/** Was it sent from our own domain? `from` is a bare address, or one between < and > after a name. */
const ours = (from: unknown) => {
  const at = typeof from === "string" ? /@([^@\s<>]+?)>?\s*$/.exec(from)?.[1].toLowerCase() : undefined;
  return !!at && at === fromAddress().split("@").at(-1)!.toLowerCase();
};

/** Development: each email is a file in .data/outbox, to be read (and opened) there. Nothing leaves. */
const outbox: EmailProvider = {
  async send(m) {
    const dir = path.join(process.cwd(), ".data", "outbox");
    const file = path.join(dir, createHash("sha256").update(m.key).digest("hex").slice(0, 24));
    await mkdir(dir, { recursive: true });
    try {
      await writeFile(`${file}.json`, JSON.stringify({ ...m, at: Date.now() }, null, 2), { flag: "wx" });
      await writeFile(`${file}.html`, m.html);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") return "failed";
    }
    return "sent";
  },
  troubles: async () => null,
};

/**
 * The provider in use, or null when email is off. In production it takes all three settings: without the
 * webhook's secret we wouldn't hear about bounces, and without ours nothing we keep could be told apart.
 */
export function provider(): EmailProvider | null {
  const { RESEND_API_KEY: key, RESEND_WEBHOOK_SECRET: hook, EMAIL_SECRET: secret, EMAIL_OUTBOX, VERCEL, NODE_ENV } = process.env;
  if (key) return hook && secret && secret.length >= 32 ? resend(key, hook) : null;
  return !VERCEL && (NODE_ENV !== "production" || EMAIL_OUTBOX === "on") ? outbox : null;
}

export const fromAddress = () => process.env.EMAIL_FROM || "invitations@magic-envelope.com";
/** The provider's daily allowance. Resend's free plan: 100, counted per UTC day. */
export const dailyCap = () => Math.max(1, Math.floor(Number(process.env.EMAIL_DAILY_CAP)) || 100);
