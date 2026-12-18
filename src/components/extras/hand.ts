/**
 * A zip, a ribbon or a foil, on an envelope that opens (its canvases are laid out by craft.tsx), or as a still picture
 * for every other place an envelope is shown. Loaded only for letters that have one.
 */
import type { Motion } from "../closure/motion";
import type { ClosureModel } from "../closure/still";
import { board, cv, offscreen, x2, type Board } from "./kit";

type Drawn = Extract<ClosureModel, { type: "zip" | "ribbon" | "scratch" }>;
type Boards = { top: Board; flap: Board; pocket: Board; inside?: Board };

async function make(c: Drawn, b: Boards): Promise<Motion> {
  if (c.type === "zip") return (await import("./zip")).zip({ tape: c.tape, metal: c.metal, charms: (c.srcs ?? []).filter((s): s is string => !!s) }, { low: b.pocket, high: b.flap, top: b.top, inside: b.inside });
  if (c.type === "ribbon") return (await import("./ribbon")).bow(c, b.top);
  const { stampInk } = await import("./stamp");
  return (await import("./foil")).foil({ under: c.under, color: c.color, ink: stampInk(c.color) }, b.top);
}

/** On the envelope's own canvases. Null if it can't be drawn (no WebGL for cloth, a picture that never came). */
export async function drawnInHand(envelope: HTMLElement, c: Drawn): Promise<Motion | null> {
  const at = (n: string) => envelope.querySelector<HTMLCanvasElement>(`[data-closure=${n}]`);
  const top = at("top"), flap = at("flap"), pocket = at("pocket"), inside = at("inside");
  if (!top || !flap || !pocket) return null;
  try { return await make(c, { top: board(top), flap: board(flap), pocket: board(pocket), ...(inside ? { inside: board(inside) } : {}) }); }
  catch (e) { console.error("closure not drawn", e); return null; }
}

/** Lying still, as one picture over the envelope and its room: where it shows but doesn't open. */
export async function stillOf(c: Drawn, width = 720): Promise<string> {
  const b = { top: offscreen(width), flap: offscreen(width), pocket: offscreen(width) };
  (await make(c, b)).show(0);
  const out = cv(b.top.c.width, b.top.c.height), x = x2(out);
  for (const k of ["pocket", "flap", "top"] as const) x.drawImage(b[k].c, 0, 0);
  return out.toDataURL("image/png");
}
