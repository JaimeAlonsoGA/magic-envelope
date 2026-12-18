/**
 * The ticket that closes an event's envelope, with the event's own name, date, time and place: nobody fills it in.
 * This is where everything on it goes, in its own units; the browser (components/closure) and the link's preview
 * draw the same shapes and lines.
 */
import { formatDate, dateParts } from "../actions";
import { countdownTarget } from "../blocks";
import { luminance, shade } from "../color";
import { t } from "../i18n";
import type { Card } from "../model";
import { fillName } from "../personalize";
import { whenTime } from "../when";
import { rnd } from "./relief";

/** Its size, where it tears, and where it lies on the 300×200 envelope (top-left, then a small turn around its middle). */
export const TICKET = { w: 92, h: 138, cut: 99, x: 104, y: 22, tilt: -2.9 } as const;

export type TicketText = { title: string; day: string; month: string; line: string; admit: string; name: string };
export type TicketView = TicketText & { color: string };

export function ticketText(card: Card, guestName?: string): TicketText {
  const of = <T extends string>(type: T) => card.blocks.find((b): b is Extract<Card["blocks"][number], { type: T }> => b.type === type);
  const when = of("date")?.start || countdownTarget(card, of("countdown")?.to ?? ""), known = !Number.isNaN(whenTime(when));
  const place = of("place"), heading = card.blocks.find((b) => b.type === "heading" && b.text.trim());
  const part = (o: Intl.DateTimeFormatOptions) => (known ? formatDate(when, card.lang, o) : "");
  return {
    title: heading?.type === "heading" ? fillName(heading.text, card, guestName).replace(/\s+/g, " ").trim() : "",
    day: known ? String(new Date(whenTime(when)).getDate()) : "",
    month: `${part({ month: "short" }).replace(/\.$/, "")} ${part({ year: "numeric" })}`.trim(),
    line: [known ? dateParts(when, card.lang)?.time : "", place?.name.trim() || place?.address.split(",")[0].trim()].filter(Boolean).join(" · "),
    admit: t(card.lang).guest.admit,
    name: guestName?.trim() ?? "",
  };
}

/* The face is Bebas Neue: all capitals, so how wide a line will be can be told without measuring it. */
const em = (s: string) => [...s].reduce((n, c) => n + (c === " " ? 0.17 : /[IÍÌÏ1.,:;'’!|·-]/.test(c) ? 0.2 : /[MWmw]/.test(c) ? 0.53 : /[⺀-￿]|\p{Extended_Pictographic}/u.test(c) ? 1.02 : /[\p{Script=Latin}\d]/u.test(c) ? 0.405 : 0.62), 0);

export type Line = { text: string; y: number; size: number };

/** Cut short what wouldn't be legible. */
const short = (s: string, max: number) => { if (em(s) <= max) return s; let r = [...s]; while (r.length > 1 && em(`${r.join("")}…`) > max) r = r.slice(0, -1); return `${r.join("").trimEnd()}…`; };

/** Words in up to `rows` lines, as large as they fit between top and bottom, centred there. `y` is each baseline. */
function block(text: string, w: number, top: number, bottom: number, rows: number, cap: number): Line[] {
  const words = text.split(" ").filter(Boolean);
  if (!words.length) return [];
  let best: { lines: string[]; size: number } | null = null;
  for (let n = 1; n <= Math.min(rows, words.length); n++) {
    // the narrowest column that takes the words in n lines
    const total = em(text);
    for (let max = total / n; max <= total + 0.01; max += 0.15) {
      const lines = [""];
      for (const word of words) { const last = lines[lines.length - 1], next = last ? `${last} ${word}` : word; if (!last || em(next) <= max + 0.001) lines[lines.length - 1] = next; else lines.push(word); }
      if (lines.length > n) continue;
      const size = Math.min(cap, w / Math.max(...lines.map(em)), (bottom - top) / (lines.length * 0.86));
      if (!best || size > best.size + 0.4) best = { lines, size };
      break;
    }
  }
  let { lines, size } = best!;
  const MIN = 6;
  if (size < MIN) { size = MIN; const all = lines.join(" ").split(" "); lines = [""]; for (const word of all) { const last = lines[lines.length - 1]; if (!last || em(`${last} ${word}`) <= w / MIN || lines.length === rows) lines[lines.length - 1] = last ? `${last} ${word}` : word; else lines.push(word); } lines = lines.map((l) => short(l, w / MIN)); }
  const step = size * 0.86, first = (top + bottom) / 2 - (step * lines.length) / 2 + step - size * 0.08;
  return lines.map((l, i) => ({ text: l, size, y: first + i * step }));
}
const one = (text: string, y: number, size: number, w: number, min: number): Line[] => {
  if (!text) return [];
  const fit = Math.min(size, w / em(text));
  return [{ text: fit < min ? short(text, w / min) : text, size: Math.max(min, fit), y }];
};

const { w: W, h: H, cut: CUT } = TICKET;
const f = (n: number) => +n.toFixed(2);

/** One half's outline: small bites along the outer edge, a larger one at each side of the tear, and its row of holes. */
function half(y0: number, y1: number, tear: "top" | "bottom") {
  const bites = 13, b = W / bites, notch = 4.6, hole = 0.75, gap = 3.4;
  const edge = (y: number, dir: 1 | -1, round: boolean) => {
    // from left to right (dir 1) or back; the bite always goes into the paper
    let d = "";
    if (round) for (let i = 0; i < bites; i++) { const x = dir > 0 ? i * b : W - i * b; d += `L${f(x + dir * (b / 2 - 1.5))} ${y}A1.5 1.5 0 0 0 ${f(x + dir * (b / 2 + 1.5))} ${y}`; }
    else for (let x = 8.5; x < W - 6; x += gap) { const at = dir > 0 ? x : W - x; d += `L${f(at - dir * hole)} ${y}A${hole} ${hole} 0 0 0 ${f(at + dir * hole)} ${y}`; }
    return d;
  };
  return tear === "bottom"
    ? `M0 ${y0}${edge(y0, 1, true)}L${W} ${y0}L${W} ${y1 - notch}A${notch} ${notch} 0 0 0 ${W - notch} ${y1}${edge(y1, -1, false)}L${notch} ${y1}A${notch} ${notch} 0 0 0 0 ${y1 - notch}Z`
    : `M${notch} ${y0}${edge(y0, 1, false)}L${W - notch} ${y0}A${notch} ${notch} 0 0 0 ${W} ${y0 + notch}L${W} ${y1}${edge(y1, -1, true)}L0 ${y1}L0 ${y0 + notch}A${notch} ${notch} 0 0 0 ${notch} ${y0}Z`;
}
export const TICKET_BODY = half(0, CUT, "bottom"), TICKET_STUB = half(CUT, H, "top");
/** The bars of its code: for looks, it says nothing. */
export const TICKET_BARS: { x: number; w: number }[] = [];
for (let i = 0, a = 15; a < W - 16; i++) { const w = (1 + Math.floor(rnd(i + 40) * 3)) * 0.8; TICKET_BARS.push({ x: f(a), w: f(w) }); a += w + 1 + rnd(i + 8); }
export const BARS_Y = 125, BARS_H = 7;

export function ticketLayout(v: TicketView) {
  const title = v.title.toLocaleUpperCase() || (v.day ? "" : v.admit.toLocaleUpperCase()), w = W - 18, up = (s: string) => s.toLocaleUpperCase();
  const body = v.day
    ? [...block(title, w, 10, 36, 2, 17), { text: v.day, size: title ? 42 : 56, y: title ? 69 : 60 }, ...one(up(v.month), 79.5, 10, w, 6), ...one(up(v.line), 88.5, 8.5, w, 5.4)]
    : [...block(title, w, v.line ? 14 : 12, v.line ? 76 : 88, 4, 24), ...one(up(v.line), 87, 9, w, 5.4)];
  const stub = [...one(up(v.admit), v.name ? 112.5 : 118, v.name ? 11 : 15, W - 22, 6), ...one(up(v.name), 121.5, 9, W - 22, 5.4)];
  return { body, stub, frame: { x: 5, y: 5, w: W - 10, h: CUT - 11 }, light: shade(v.color, 0.1), dark: shade(v.color, -0.08), ink: luminance(v.color) > 0.32 ? "#1e1e1e" : "#fffaf0" };
}
