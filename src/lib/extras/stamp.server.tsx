import "server-only";
import { readFile } from "fs/promises";
import { ImageResponse } from "next/og";
import path from "path";
import sharp from "sharp";
import type { Face, Postal } from "@/components/extras/stamp";
import { shade } from "../color";
import { isOwnImage } from "../media";
import { ogFont } from "../og-fonts.server";
import { readImage } from "../store.server";

/**
 * A drawn or photo stamp, made on the server with no browser, for the corner of a letter downloaded as a picture
 * (the same stamp components/extras/stamp.ts draws for people, a little plainer).
 */
const W = 66, H = 84, S = 6, M = 4.5;

const dataUrl = (b: Buffer, type: string) => `data:${type};base64,${b.toString("base64")}`;

async function picture(face: Face): Promise<string | null> {
  try {
    if (face.image) {
      const name = isOwnImage(face.image) ? new URL(face.image, "http://x").pathname.slice("/api/file/".length) : null;
      const file = name && await readImage(name);
      if (!file) return null;
      return dataUrl(await sharp(file, { limitInputPixels: 60_000_000, autoOrient: true }).resize(Math.round((W - 2 * M) * S), Math.round((H - 2 * M) * S), { fit: "cover", position: "attention" }).jpeg({ quality: 86 }).toBuffer(), "image/jpeg");
    }
    if (face.art) return dataUrl(await sharp(await readFile(path.join(process.cwd(), "public", "closure", `${face.art}.webp`))).png().toBuffer(), "image/png");
  } catch (e) {
    console.error("stamp picture", e);
  }
  return null;
}

/** The stamp as a PNG, W×H at S pixels a unit, its edges perforated. */
export async function drawStamp(face: Face, p?: Postal): Promise<Buffer> {
  const town = (p?.town ?? "").toLocaleUpperCase().slice(0, 24), day = p?.day;
  const [pic, font] = await Promise.all([picture(face), town || day ? ogFont("bebas", `${day ?? ""}${town}${p?.month ?? ""}${p?.year ?? ""}`) : null]);
  const w = (W - 2 * M) * S, h = (H - 2 * M) * S, m = M * S, photo = !!face.image && !!pic;
  const hill = (y: number, k: number) => `M0 ${h} ${Array.from({ length: 21 }, (_, i) => `L${(i / 20) * w} ${h * y + Math.sin((i / 20) * 4.2 + k) * h * 0.035}`).join(" ")} L${w} ${h}Z`;
  const drawn = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#fdfaf2", padding: m }}>
        <div style={{ position: "relative", display: "flex", width: w, height: h, overflow: "hidden", background: photo ? "#222" : `radial-gradient(circle at 50% 47%, ${face.glow} 0%, ${face.sky} 75%)`, fontFamily: font ? "bebas" : undefined, color: "#fffaf0" }}>
          {!photo && (
            <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", left: 0, top: 0 }}>
              <path d={hill(0.755, 0.4)} fill={shade(face.sky, -0.16)} />
              <path d={hill(0.8, 2.1)} fill={shade(face.ink, 0.06)} />
            </svg>
          )}
          {face.drawing && (
            <svg width={w * 0.78} height={w * 0.78} viewBox="0 0 1 1" style={{ position: "absolute", left: w * 0.11, top: h * 0.47 - w * 0.78 * 0.52 }}>
              {face.drawing.map((l, i) => <path key={i} d={`M${l.map((q) => q.join(" ")).join("L")}${l.length < 2 ? "h.001" : ""}`} fill="none" stroke={face.ink} strokeWidth=".075" strokeLinecap="round" strokeLinejoin="round" />)}
            </svg>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn by next/og, not a page */}
          {pic && <img src={pic} width={photo ? w : w * 0.94} height={photo ? h : w * 0.94} style={{ position: "absolute", left: photo ? 0 : w * 0.03, top: photo ? 0 : h * 0.47 - w * 0.47 }} />}
          {photo && (town || day) && <div style={{ position: "absolute", left: 0, bottom: 0, width: w, height: h * 0.34, display: "flex", backgroundImage: "linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,.55))" }} />}
          {(town || day) && (
            <div style={{ position: "absolute", left: 2.4 * S, bottom: 2.4 * S, display: "flex", flexDirection: "column", letterSpacing: 0.35 * S }}>
              {town && <div style={{ fontSize: Math.min(5.4 * S, ((w - (day ? 20 : 5) * S) / Math.max(1, town.length)) * 1.9), lineHeight: 1 }}>{town}</div>}
              {day && <div style={{ fontSize: 4.4 * S, lineHeight: 1 }}>{`${p?.month} ${p?.year}`}</div>}
            </div>
          )}
          {day && <div style={{ position: "absolute", right: 2.2 * S, bottom: 1.6 * S, fontSize: 13.5 * S, lineHeight: 1 }}>{String(day)}</div>}
        </div>
      </div>
    ),
    { width: W * S, height: H * S, fonts: font ? [font] : undefined },
  );
  const png = Buffer.from(await drawn.arrayBuffer()), r = 1.32 * 12 * (S / 12), holes: string[] = [];
  for (let i = 0; i <= 15; i++) { const a = (i / 15) * W * S; holes.push(`<circle cx="${a}" cy="0" r="${r}"/><circle cx="${a}" cy="${H * S}" r="${r}"/>`); }
  for (let i = 0; i <= 19; i++) { const b = (i / 19) * H * S; holes.push(`<circle cx="0" cy="${b}" r="${r}"/><circle cx="${W * S}" cy="${b}" r="${r}"/>`); }
  return sharp(png).ensureAlpha().composite([{ input: Buffer.from(`<svg width="${W * S}" height="${H * S}">${holes.join("")}</svg>`), blend: "dest-out" }]).png().toBuffer();
}
