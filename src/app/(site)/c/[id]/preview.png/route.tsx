import { ImageResponse } from "next/og";
import { spend } from "@/lib/budget.server";
import sharp from "sharp";
import { backdrop } from "@/lib/backdrop";
import { cardTitle } from "@/lib/blocks";
import { placeOf, type Look } from "@/lib/closure/look";
import { draw } from "@/lib/closure/picture.server";
import { BARS_H, BARS_Y, TICKET, TICKET_BARS, TICKET_BODY, TICKET_STUB, ticketLayout, type TicketView } from "@/lib/closure/ticket";
import { ENV, envelopePalette } from "@/lib/craft";
import { cardStyle, envelopeOf } from "@/lib/envelope";
import { FlatBits, FlatFoil, FlatRibbon, FlatZip } from "@/lib/extras/flat";
import { ogFont } from "@/lib/og-fonts.server";
import { SHORT } from "@/lib/cache";
import { ogImage } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { loadPublished } from "@/lib/store.server";

const W = 1200, H = 630;
/** An envelope's words, as many as fit in it: drawing thousands would hold up everybody else. */
const cut = (s: string) => { const c = [...s.slice(0, 400)]; return c.length > 100 ? `${c.slice(0, 99).join("").trimEnd()}…` : c.join(""); };
const K = 2.96, EW = 300 * K, EH = 200 * K; // the app's 3:2 envelope, as large as the frame allows

/** The sticker and its shadow, as pictures. A preview without it is better than none. */
async function picture(look: Look) {
  try {
    const drawn = await draw(look, 480), png = await drawn.clone().png().toBuffer();
    const dark = await sharp(png).ensureAlpha().linear([0, 0, 0, 0.42], [0, 0, 0, 0]).blur(9).png().toBuffer();
    const url = (b: Buffer) => `data:image/png;base64,${b.toString("base64")}`;
    return { src: url(png), shadow: url(dark) };
  } catch (e) {
    console.error("closure not drawn", e);
    return null;
  }
}

function TicketPicture({ view, k }: { view: TicketView; k: number }) {
  const t = ticketLayout(view), w = TICKET.w * k, h = TICKET.h * k;
  return (
    <div style={{ position: "relative", display: "flex", width: w, height: h, transform: `rotate(${TICKET.tilt}deg)`, fontFamily: "bebas", color: t.ink }}>
      <svg width={w} height={h + 4 * k} viewBox={`0 0 ${TICKET.w} ${TICKET.h + 4}`} style={{ position: "absolute", left: 0, top: 0 }}>
        {[2.4, 1.6, 0.8].map((y) => [TICKET_BODY, TICKET_STUB].map((d) => <path key={d + y} d={d} transform={`translate(0 ${y})`} fill="#000" fillOpacity="0.1" />))}
        <path d={TICKET_BODY} fill={t.light} />
        <path d={TICKET_STUB} fill={view.color} />
        <rect x={t.frame.x} y={t.frame.y} width={t.frame.w} height={t.frame.h} fill="none" stroke={t.ink} strokeOpacity="0.5" strokeWidth="0.6" />
        {TICKET_BARS.map((b) => <rect key={b.x} x={b.x} y={BARS_Y} width={b.w} height={BARS_H} fill={t.ink} />)}
      </svg>
      {[...t.body, ...t.stub].map((l, i) => (
        // a line's baseline sits 0.9 of the way down Bebas Neue's own line box
        <div key={i} style={{ position: "absolute", left: 0, width: w, top: (l.y - l.size * 0.95) * k, height: l.size * 1.2 * k, fontSize: l.size * k, lineHeight: 1.2, display: "flex", justifyContent: "center", whiteSpace: "nowrap" }}>{l.text}</div>
      ))}
    </div>
  );
}

/**
 * Link preview (WhatsApp, iMessage, Telegram…): the back of the envelope the guest will open, with what closes it
 * larger than life and who it's for under it. In a chat this is as wide as three fingers, so it shows those two
 * things and nothing else.
 */
export async function GET(req: Request, ctx: RouteContext<"/c/[id]/preview.png">) {
  const { id } = await ctx.params;
  const q = new URL(req.url).searchParams;
  const g = q.get("g") ?? undefined;
  const data = await loadPublished(id, g);
  if (!data) return new Response("Not found", { status: 404 });
  // after the day's total, or this letter's part of it, the site's own picture: a chat always has something to show
  if (!(await spend("preview", id))) return new Response(null, { status: 302, headers: { location: `${SITE_URL}${ogImage(data.card.lang).url}`, "cache-control": "no-store" } });
  const style = cardStyle(data.card), env = envelopeOf(data.card, data.guestName), behind = backdrop(style), c = envelopePalette(env.paper);
  const front = env.slots["front-center"];
  const name = cut(((front?.kind === "heading" && front.text) || cardTitle(data.card, data.guestName)).replace(/\s+/g, " ").trim());
  const { closure } = env;
  const ticket: TicketView | null = closure.type === "ticket" ? { ...closure.text, color: closure.color } : null;
  const t = ticket && ticketLayout(ticket);
  const [font, bebas, pic, charms] = await Promise.all([
    ogFont(style.sign, name),
    t ? ogFont("bebas", [...t.body, ...t.stub].map((l) => l.text).join("")) : null,
    closure.type === "sticker" ? picture(closure.look) : null,
    closure.type === "zip" ? Promise.all(closure.charms.map((l) => picture(l).then((p) => p?.src ?? null))) : [],
  ]);
  const at = closure.type === "sticker" ? placeOf(closure.look) : null;
  const side = at ? at.size * (at.size > 100 ? 1.5 : 1.36) * K : 0, middle = (at ? 88 : 80) * K;
  const size = Math.max(40, Math.min(ticket ? 74 : 92, Math.floor((EW * 0.86) / (Math.max(4, name.length) * 0.5))));
  const edge = { stroke: c.edge, strokeWidth: 0.8, strokeLinejoin: "round" as const };
  const fonts = [font, bebas].filter((f) => !!f);

  // Buffer the PNG. A streamed body has no Content-Length, and a chat crawler that times out
  // on the first (cold) draw keeps that failure. `v` matches the letter's revision.
  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: behind.color, backgroundImage: `radial-gradient(circle at 50% 50%, ${behind.glow} 0%, ${behind.color} 70%)` }}>
        <div style={{ position: "relative", width: EW, height: EH, display: "flex", borderRadius: 6 * K, boxShadow: `0 0 0 ${behind.rim.envelope ? 2 : 0}px ${behind.rim.envelope ?? "transparent"}, 0 24px 50px rgba(0,0,0,.4)`, color: env.ink }}>
          <svg width={EW} height={EH} viewBox="0 0 300 200" style={{ position: "absolute", left: 0, top: 0, borderRadius: 6 * K }}>
            <rect width="300" height="200" rx="6" fill={c.bottom} />
            <path d={ENV.left} fill={c.side} {...edge} />
            <path d={ENV.right} fill={c.side} {...edge} />
            <path d={ENV.bottom} fill={c.bottom} {...edge} />
            {env.confetti && FlatBits({ bits: env.confetti.bits, tints: env.confetti.tints })}
            <path d={ENV.flap} fill={c.flap} {...edge} />
            {closure.type === "zip" && FlatZip({ tape: closure.tape, metal: closure.metal, charms })}
            {closure.type === "ribbon" && FlatRibbon({ cloth: closure.cloth, color: closure.color })}
            {closure.type === "scratch" && FlatFoil({ color: closure.color })}
          </svg>
          {name && (
            <div style={{ position: "absolute", left: EW * 0.05, width: EW * 0.9, bottom: 8 * K, height: 34 * K, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
              <div style={{ display: "block", maxWidth: EW * 0.9, ...(font ? { fontFamily: style.sign } : {}), fontSize: size, lineHeight: 1.15, textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</div>
            </div>
          )}
          {/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text -- drawn by next/og, not a page */}
          {pic && [["shadow", 10], ["src", 0]].map(([k, y]) => <img key={k} src={pic[k as "src"]} width={side} height={side} style={{ position: "absolute", left: EW / 2 - side / 2, top: middle - side / 2 + (y as number) }} />)}
          {/* eslint-enable */}
          {ticket && <div style={{ position: "absolute", left: 0, top: 4 * K, width: EW, display: "flex", justifyContent: "center" }}><TicketPicture view={ticket} k={K * 1.07} /></div>}
        </div>
      </div>
    ),
    { width: W, height: H, emoji: "twemoji", fonts: fonts.length ? fonts : undefined },
  );
  let bytes: ArrayBuffer;
  try {
    bytes = await image.arrayBuffer();
  } catch (e) {
    console.error(e);
    return new Response("Failed to generate the image", { status: 500 });
  }
  if (!bytes.byteLength) return new Response("Failed to generate the image", { status: 500 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": "image/png",
      "content-length": String(bytes.byteLength),
      ...SHORT,
      "x-content-type-options": "nosniff",
    },
  });
}
