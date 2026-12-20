import "server-only";
import { picturesOf } from "./pictures";
import { createHash } from "crypto";
import { lookup } from "dns";
import { isIP, type LookupFunction } from "net";
import { Agent, fetch } from "undici";
import { hostOf, safeUrl } from "./actions";
import { DEFAULT } from "./closure/defaults";
import { directImageUrl, isOwnImage } from "./media";
import type { Block, Card } from "./model";
import { isPublicAddress } from "./public-address";
import { readImage, saveImage } from "./store.server";
import { VIDEO_MAX_BYTES, videoSource } from "./video";
import { canClip, spotifyUri } from "./music";

const MAX_BYTES = 8_000_000;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

function blockedHost(host: string) {
  const h = host.toLowerCase().replace(/\.$/, "");
  return h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal") || h === "metadata.google.internal" || h === "0.0.0.0";
}

/** Width and height from the file header, when the format is one we know. */
export function imageSize(buf: Uint8Array): { width: number; height: number } | null {
  if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50) {
    const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }
  if (buf.length > 10 && buf[0] === 0x47 && buf[1] === 0x49) return { width: buf[6] | (buf[7] << 8), height: buf[8] | (buf[9] << 8) };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) break;
      const marker = buf[i + 1];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) return { width: (buf[i + 7] << 8) | buf[i + 8], height: (buf[i + 5] << 8) | buf[i + 6] };
      i += 2 + ((buf[i + 2] << 8) | buf[i + 3]);
    }
  }
  return null;
}

function sniff(buf: Uint8Array): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50) return "image/png";
  if (buf[0] === 0x47 && buf[1] === 0x49) return "image/gif";
  if (buf.length > 12 && buf[0] === 0x52 && buf[8] === 0x57) return "image/webp";
  return null;
}

/**
 * Every connection resolves through here, so the address checked is the address connected to: a
 * name that answers public for a pre-check and private for the fetch (DNS rebinding) gets nowhere.
 */
const publicOnly: LookupFunction = (hostname, options, callback) =>
  lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = addresses as unknown as { address: string; family: number }[];
    if (!list.length || list.some((a) => !isPublicAddress(a.address))) return callback(new Error("blocked address"), "", 4);
    if (options.all) (callback as unknown as (e: null, a: typeof list) => void)(null, list);
    else callback(null, list[0].address, list[0].family);
  });
const publicAgent = new Agent({ connect: { lookup: publicOnly } });

/** The body, stopping as soon as it passes `max` (a declared or an endless size never reaches memory). */
async function readCapped(res: Awaited<ReturnType<typeof fetch>>, max: number) {
  if (Number(res.headers.get("content-length") ?? 0) > max) throw new Error("too big");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of res.body ?? []) {
    size += chunk.byteLength;
    if (size > max) throw new Error("too big");
    chunks.push(chunk);
  }
  const buf = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { buf.set(c, at); at += c.byteLength; }
  return buf;
}

/** Fetch one public image. Refuses private hosts, odd ports and anything that isn't a picture. */
async function fetchPublicImage(raw: string, hops = 0): Promise<{ buf: Uint8Array; type: string }> {
  const u = new URL(raw);
  if (u.username || u.password || (u.protocol !== "https:" && u.protocol !== "http:")) throw new Error("bad url");
  if (u.port && u.port !== "80" && u.port !== "443") throw new Error("bad port");
  if (blockedHost(u.hostname)) throw new Error("blocked host");
  const ip = u.hostname.replace(/^\[|\]$/g, ""); // an IPv6 comes in brackets
  if (isIP(ip) && !isPublicAddress(ip)) throw new Error("blocked address");
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 12_000);
  try {
    const res = await fetch(u, {
      dispatcher: publicAgent, redirect: "manual", signal: ac.signal,
      headers: {
        accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8",
        // A product-only token is refused by several image hosts. This still names us.
        "user-agent": "Mozilla/5.0 (compatible; MagicEnvelope/1.0; +https://magic-envelope.com)",
      },
    });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers.get("location");
      if (!loc || hops >= 3) throw new Error("redirect");
      return fetchPublicImage(new URL(loc, u).href, hops + 1);
    }
    if (!res.ok) throw new Error(String(res.status));
    const buf = await readCapped(res, MAX_BYTES);
    const type = sniff(buf);
    if (!type || !EXT[type]) throw new Error("not an image");
    return { buf, type };
  } finally {
    clearTimeout(timer);
  }
}

type Copy = { name: string; width: number; height: number; edge: number };
/** The copies we have of a source, largest first. A later, sharper one may have another extension; letters keep the one they name. */
async function cached(hash: string): Promise<Copy[]> {
  const found: Copy[] = [];
  for (const ext of ["jpg", "png", "webp", "gif"]) {
    const name = `remote-${hash}.${ext}`;
    const buf = await readImage(name);
    if (!buf) continue;
    const size = imageSize(buf);
    found.push({ name, width: size?.width ?? 0, height: size?.height ?? 0, edge: size ? Math.max(size.width, size.height) : 1600 });
  }
  return found.sort((a, b) => b.edge - a.edge);
}

/** File id of a Drive share link or an lh3 /d/<id> address, when there is one. */
function driveFileId(raw: string): string | null {
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "drive.google.com" || host === "docs.google.com")
      return u.pathname.match(/\/d\/([^/]+)/)?.[1] ?? u.searchParams.get("id");
    if (host.endsWith("googleusercontent.com") || host.endsWith("ggpht.com"))
      return u.pathname.match(/\/d\/([^/=?#]+)/)?.[1] ?? null;
  } catch { /* caller treats this as a normal URL */ }
  return null;
}

/**
 * Drive's lh3 address often answers with a small preview even at =s0. The download URL is the file
 * itself. Use that whenever it is a real image; only fall back to the preview hosts if it isn't.
 */
async function fetchBest(raw: string): Promise<{ buf: Uint8Array; type: string }> {
  const direct = directImageUrl(raw);
  const id = driveFileId(raw) ?? driveFileId(direct);
  const urls = id
    ? [
        `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`,
        `https://lh3.googleusercontent.com/d/${id}=s0`,
        `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w2400`,
      ]
    : [direct];
  let best: { buf: Uint8Array; type: string; edge: number } | null = null;
  let last: unknown;
  for (const url of urls) {
    try {
      const got = await fetchPublicImage(url);
      const size = imageSize(got.buf);
      const edge = size ? Math.max(size.width, size.height) : 10_000;
      if (!best || edge > best.edge) best = { ...got, edge };
      const original = url.includes("export=download");
      if (edge >= 1600 || (original && edge >= 400)) break;
    } catch (e) {
      last = e;
    }
  }
  if (!best) throw last instanceof Error ? last : new Error("not an image");
  return best;
}

/**
 * Copy a remote image onto our file store and return its same-origin URL.
 * The same source URL always maps to the same file, so repeat publishes don't duplicate it.
 */
export async function ingestRemoteImage(raw: string): Promise<{ src: string; width: number; height: number }> {
  const safe = safeUrl(raw);
  if (!safe) throw new Error("bad url");
  if (isOwnImage(safe)) {
    const path = safe.startsWith("/") ? safe : new URL(safe).pathname;
    return { src: path, width: 0, height: 0 };
  }
  const direct = directImageUrl(safe);
  const hash = createHash("sha256").update(direct).digest("hex").slice(0, 24);
  const drive = !!(driveFileId(safe) ?? driveFileId(direct));
  const copies = await cached(hash);
  const best = copies[0];
  // A previous copy of a Drive link may be the tiny preview. Look for a better one when we can.
  if (best && (!drive || best.edge >= 900)) return { src: `/api/file/${best.name}`, width: best.width, height: best.height };
  const got = await fetchBest(safe);
  const size = imageSize(got.buf);
  if (best && size && Math.max(size.width, size.height) <= best.edge) return { src: `/api/file/${best.name}`, width: best.width, height: best.height };
  const name = `remote-${hash}.${EXT[got.type]}`;
  const src = await saveImage(name, got.buf, got.type, { replaces: copies.some((c) => c.name === name) });
  return { src, width: size?.width ?? 0, height: size?.height ?? 0 };
}

/**
 * Replace every remote picture on a letter with a copy we host, so guests and exports never depend
 * on another site's CORS or thumbnail size. A picture we can't copy is left as-is (the page still
 * tries it through /api/media) and reported. `brought`: the names of the copies.
 */
export async function copyCardImages(card: Card): Promise<{ card: Card; warnings: string[]; brought: string[] }> {
  const warnings: string[] = [];
  const copy = async (src: string, label: string) => {
    if (!/^https?:\/\//i.test(src) || isOwnImage(src)) return src;
    try {
      const got = await ingestRemoteImage(src);
      if (got.width > 0 && Math.max(got.width, got.height) < 900)
        warnings.push(`${label} is only ${got.width}×${got.height}px, so it will look soft. Upload a larger file, or a public Google Drive link — those are copied at full size.`);
      return got.src;
    } catch {
      warnings.push(`${label} could not be copied from ${hostOf(src)}. Upload the file, or use a link that is public and points at the image itself.`);
      return src;
    }
  };
  const blocks: Block[] = [];
  for (const b of card.blocks) {
    if (b.type === "image" && b.src.trim()) blocks.push({ ...b, src: await copy(b.src, "An image") });
    else if (b.type === "surprise" && b.content === "image" && b.src.trim()) blocks.push({ ...b, src: await copy(b.src, "The surprise's picture") });
    else if ((b.type === "video" || (b.type === "surprise" && b.content === "video")) && b.src.trim() && !videoSource(b.src)) {
      warnings.push(`A video can't play from ${hostOf(b.src) || "that address"}: use a YouTube or Vimeo link, or upload the file (POST /api/upload, up to ${VIDEO_MAX_BYTES / 1024 / 1024} MB) and use the returned src.`);
      blocks.push(b);
    }
    else if (b.type === "music" && (b.start !== undefined || b.end !== undefined)) {
      if (!canClip(b.href)) warnings.push("Only a YouTube link or a Spotify track plays a part of a song (start, end): this one plays from the beginning.");
      else if (spotifyUri(b.href)) warnings.push("Spotify plays the part (start, end) only for guests signed in to Spotify in their browser; everyone else hears Spotify's own 30-second preview. A YouTube link plays the part for everyone.");
      else if (b.end !== undefined && b.end <= (b.start ?? 0)) warnings.push(`The song ends (${b.end} s) before it starts (${b.start ?? 0} s): it plays to the end. Set end after start.`);
      blocks.push(b);
    }
    else if (b.type === "dress") {
      const board = [];
      for (const it of b.board) board.push(it.kind === "image" && it.value.trim() ? { ...it, value: await copy(it.value, "A dress-code image") } : it);
      blocks.push({ ...b, board });
    } else blocks.push(b);
  }
  let { closure, lining, scratch, envelope } = card;
  if (closure?.type === "sticker" && closure.art.type === "image") {
    const src = await copy(closure.art.src, "The closure's photo");
    // the envelope can only carry a photo we hold: without one it closes as its occasion does
    closure = isOwnImage(src) ? { ...closure, art: { type: "image", src } } : DEFAULT[card.kind].closure;
  }
  if (closure?.type === "zip" && closure.charm?.type === "image") {
    const src = await copy(closure.charm.src, "The zip's charm");
    closure = isOwnImage(src) ? { ...closure, charm: { type: "image", src } } : { ...closure, charm: undefined };
  }
  // the same for the envelope's other pictures: one we can't hold gives way to the occasion's own
  if (lining && "image" in lining) { const src = await copy(lining.image, "The lining's picture"); lining = isOwnImage(src) ? { image: src } : { pattern: "art" }; }
  if (scratch?.under && typeof scratch.under === "object") { const src = await copy(scratch.under.image, "The picture under the foil"); scratch = { ...scratch, under: isOwnImage(src) ? { image: src } : "art" }; }
  const stamp = envelope?.blocks["front-tr"];
  if (envelope && stamp?.type === "stamp" && stamp.image) {
    const src = await copy(stamp.image, "The stamp's picture");
    envelope = { blocks: { ...envelope.blocks, "front-tr": isOwnImage(src) ? { ...stamp, image: src } : { ...stamp, image: undefined, art: true } } };
  }
  const had = new Set(picturesOf(card)), done = { ...card, blocks, ...(closure ? { closure } : {}), ...(lining ? { lining } : {}), ...(scratch ? { scratch } : {}), ...(envelope ? { envelope } : {}) };
  return { card: done, warnings, brought: picturesOf(done).filter((n) => !had.has(n)) };
}
