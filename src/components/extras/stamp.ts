/**
 * The postage stamp: the occasion's drawing on a sky, or a picture, with the town and the day as its value and
 * perforated edges; and the postmark pressed over it, with the town round it and the day in the middle. Drawn once
 * for each letter, as one picture for the corner of the address side.
 */
import { luminance, mixHex, shade } from "@/lib/color";
import { art, cv, font, once, picture, x2 } from "./kit";
import { rnd } from "./mesh";

export const W = 66, H = 84;
const S = 12, M = 4.5;
/** Where the stamp lies on the 300×200 front, and the box this picture covers there (stamp and postmark). */
export const STAMP_AT = { x: 219, y: 13, turn: 2.2 };
export const STAMP_BOX = { x: 178, y: 4, w: 118, h: 100 };

/** What the stamp and its postmark say: a town or a short line, and the day unless it is left out. */
export type Postal = { town: string; day?: number; month?: string; year?: number };
/** `drawing`: lines drawn by hand, 0 to 1 across and down (lib/closure/model.ts Strokes). */
export type Face = { art?: string; image?: string; drawing?: [number, number][][]; sky: string; glow: string; ink: string };

/** The colours a foil's label takes from the foil. */
export const stampInk = (color: string) => ({ sky: mixHex(color, "#ffffff", 0.35), glow: mixHex(color, "#fffbe8", 0.85), ink: shade(color, -0.5) });

/** The stamp alone, W×H at S pixels a unit: what is kept on the corner of the letter once it's open. No `p`: no words on it. */
export function stampOf(f: Face, p?: Postal): Promise<HTMLCanvasElement> {
  return once(`stamp:${JSON.stringify([f, p])}`, async () => {
    const t = cv(W * S, H * S), x = x2(t), w = Math.round((W - 2 * M) * S), h = Math.round((H - 2 * M) * S), m = Math.round(M * S);
    const photo = f.image ? await picture(f.image).catch(() => null) : null;
    x.fillStyle = "#fdfaf2"; x.fillRect(0, 0, t.width, t.height);
    x.save(); x.beginPath(); x.rect(m, m, w, h); x.clip();
    if (photo) {
      const k = Math.max(w / photo.naturalWidth, h / photo.naturalHeight), iw = photo.naturalWidth * k, ih = photo.naturalHeight * k;
      x.drawImage(photo, m - (iw - w) * 0.5, m - (ih - h) * 0.4, iw, ih);
    } else {
      const cx = m + w / 2, cy = m + h * 0.47, g = x.createRadialGradient(cx, cy, w * 0.08, cx, cy, h * 0.72);
      g.addColorStop(0, f.glow); g.addColorStop(1, f.sky); x.fillStyle = g; x.fillRect(m, m, w, h);
      // engraved light round it
      for (let i = 0; i < 120; i++) {
        const a = (i / 120) * Math.PI * 2, r0 = w * (0.30 + 0.05 * (i % 2)), l = h * 0.75;
        x.strokeStyle = i % 2 ? "#fff" : f.ink; x.globalAlpha = i % 2 ? 0.55 : 0.2; x.lineWidth = i % 2 ? 2 : 1.4;
        x.beginPath(); x.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)); x.lineTo(cx + l * Math.cos(a), cy + l * Math.sin(a)); x.stroke();
      }
      x.globalAlpha = 1;
      const hill = (y: number, col: string, k: number) => { x.fillStyle = col; x.beginPath(); x.moveTo(m, m + h); for (let a = 0; a <= w; a += 6) x.lineTo(m + a, m + h * y + Math.sin((a / w) * 4.2 + k) * h * 0.035); x.lineTo(m + w, m + h); x.fill(); };
      hill(0.755, shade(f.sky, -0.16), 0.4); hill(0.80, shade(f.ink, 0.06), 2.1);
      if (f.drawing) {
        const s = w * 0.78, ox = cx - s / 2, oy = cy - s * 0.52;
        x.save(); x.strokeStyle = f.ink; x.lineWidth = s * 0.075; x.lineCap = x.lineJoin = "round";
        x.shadowColor = "rgb(0 0 0 / .22)"; x.shadowBlur = 10; x.shadowOffsetY = 5;
        for (const line of f.drawing) {
          x.beginPath(); line.forEach(([a, b], i) => (i ? x.lineTo(ox + a * s, oy + b * s) : x.moveTo(ox + a * s, oy + b * s)));
          if (line.length < 2) x.lineTo(ox + line[0][0] * s + 0.5, oy + line[0][1] * s);
          x.stroke();
        }
        x.restore();
      }
      if (f.art) {
        const s = w * 0.94, im = await art(f.art).catch(() => null);
        if (im) { x.save(); x.shadowColor = "rgb(0 0 0 / .34)"; x.shadowBlur = 22; x.shadowOffsetY = 12; x.drawImage(im, cx - s / 2, cy - s * 0.5, s, s); x.restore(); }
      }
    }
    x.restore();
    // its words: value and town, as small as on a real one
    const face = await font("bebas", 400, "0123456789"), tall = m + h - 2.4 * S;
    if (photo && p && (p.town || p.day)) { const g = x.createLinearGradient(0, m + h * 0.66, 0, m + h); g.addColorStop(0, "#0000"); g.addColorStop(1, "rgb(0 0 0 / .55)"); x.fillStyle = g; x.fillRect(m, m + h * 0.66, w, h * 0.34); }
    x.fillStyle = "#fffaf0"; x.textBaseline = "alphabetic";
    if (p?.day) { x.textAlign = "right"; x.font = `${13.5 * S}px ${face}`; x.fillText(String(p.day), m + w - 2.2 * S, tall); }
    x.textAlign = "left";
    if ("letterSpacing" in x) x.letterSpacing = `${0.35 * S}px`;
    const town = (p?.town ?? "").toLocaleUpperCase();
    let z = 5.4 * S; x.font = `${z}px ${face}`;
    const room = w - (p?.day ? 20 : 5) * S;
    if (x.measureText(town).width > room) { z *= room / x.measureText(town).width; x.font = `${z}px ${face}`; }
    if (town) x.fillText(town, m + 2.4 * S, p?.day ? tall - 5.4 * S : tall);
    if (p?.day) { x.font = `${4.4 * S}px ${face}`; x.fillText(`${p.month} ${p.year}`, m + 2.4 * S, tall); }
    if ("letterSpacing" in x) x.letterSpacing = "0px";
    x.strokeStyle = "rgb(0 0 0 / .16)"; x.lineWidth = 1.2; x.strokeRect(m + 0.6, m + 0.6, w - 1.2, h - 1.2);
    // paper grain
    const gr = x.getImageData(0, 0, t.width, t.height), g = gr.data;
    for (let i = 0; i < g.length; i += 4) { const n = (rnd(i % 99991) - 0.5) * 9; g[i] += n; g[i + 1] += n; g[i + 2] += n; }
    x.putImageData(gr, 0, 0);
    // perforations
    x.globalCompositeOperation = "destination-out"; x.fillStyle = "#000";
    const hole = 1.32 * S, nx = 15, ny = 19, dot = (a: number, b: number) => { x.beginPath(); x.arc(a, b, hole, 0, 7); x.fill(); };
    for (let i = 0; i <= nx; i++) { const a = (i / nx) * t.width; dot(a, 0); dot(a, t.height); }
    for (let i = 0; i <= ny; i++) { const b = (i / ny) * t.height; dot(0, b); dot(t.width, b); }
    x.globalCompositeOperation = "source-over";
    return t;
  });
}

/** The cancellation: the town round it, the day in the middle and the waves that run over the stamp. */
const mark = (p: Postal, ink: string) => once(`mark:${JSON.stringify(p)}:${ink}`, async () => {
  const w = 112, h = 50, u = 10, t = cv(w * u, h * u), x = x2(t), face = await font("bebas", 400, "AÁÑ"), q = 25 * u;
  x.strokeStyle = x.fillStyle = ink;
  for (const [r, l] of [[22.6, 1.05], [14.2, 0.6]] as const) { x.lineWidth = l * u; x.beginPath(); x.arc(q, q, r * u, 0, 7); x.stroke(); }
  const arc = (s: string, r: number, size: number, up: boolean) => {
    x.font = `${size * u}px ${face}`; x.textAlign = "center"; x.textBaseline = "middle";
    const gap = 0.75 * u, ws = [...s].map((k) => x.measureText(k).width + gap), all = ws.reduce((a, b) => a + b, 0);
    let a = -all / 2;
    [...s].forEach((k, i) => { const g = (a + ws[i] / 2) / (r * u); a += ws[i]; x.save(); x.translate(q, q); x.rotate(up ? g : -g); x.translate(0, up ? -r * u : r * u); x.fillText(k, 0, 0); x.restore(); });
  };
  arc((p.town || "★").toLocaleUpperCase().slice(0, 24), 18.3, p.town.length > 18 ? 5.2 : 6.6, true); arc("★", 18.3, 4.6, false);
  x.textAlign = "center"; x.textBaseline = "middle";
  if (p.day) {
    x.font = `${13 * u}px ${face}`; x.fillText(`${p.day} ${p.month}`, q, q - 1.6 * u);
    x.font = `${6.4 * u}px ${face}`;
    if ("letterSpacing" in x) x.letterSpacing = `${u}px`;
    x.fillText(String(p.year), q + 0.5 * u, q + 7.4 * u);
    if ("letterSpacing" in x) x.letterSpacing = "0px";
  } else { x.font = `${14 * u}px ${face}`; x.fillText("★", q, q + 0.6 * u); }
  x.lineWidth = 1.05 * u; x.lineCap = "round";
  for (let i = 0; i < 4; i++) { x.beginPath(); const y = (13 + i * 8) * u, a0 = q + Math.sqrt(Math.max(0, (23.6 * u) ** 2 - (y - q) ** 2)) + u; for (let a = a0; a < w * u - 6; a += 8) x.lineTo(a, y + Math.sin((a - q) / u / 4.4) * 1.5 * u); x.stroke(); }
  // a rubber stamp never inks evenly
  const im = x.getImageData(0, 0, t.width, t.height), d = im.data;
  const n = (a: number, b: number, k: number) => { const i = Math.floor(a), j = Math.floor(b), e = a - i, g = b - j, R = (P: number, o: number) => rnd(P * 57 + o * 131 + k); return (R(i, j) * (1 - e) + R(i + 1, j) * e) * (1 - g) + (R(i, j + 1) * (1 - e) + R(i + 1, j + 1) * e) * g; };
  for (let y = 0; y < t.height; y++) for (let a = 0; a < t.width; a++) { const i = (y * t.width + a) * 4 + 3; if (d[i]) d[i] *= Math.min(1, 0.36 + 0.95 * n(a / 60, y / 60, 3)) * (n(a / 5, y / 5, 9) > 0.2 ? 1 : 0.35); }
  x.putImageData(im, 0, 0);
  return t;
});

/** Where the postmark is pressed on the front, in its units (112×50), and how it is turned. */
export const MARK_AT = { x: STAMP_AT.x - 36, y: STAMP_AT.y - 3, w: 112, h: 50, turn: -5 };

/** The stamp stuck on the address side and the postmark pressed over it, as one picture of STAMP_BOX. `ink`: the envelope's handwriting. No `p`: no postmark. */
export function stamped(f: Face, p: Postal | undefined, ink: string): Promise<string> {
  return once(`stamped:${JSON.stringify([f, p ?? null, ink])}`, async () => {
    const u = 8, B = STAMP_BOX, out = cv(B.w * u, B.h * u), o = x2(out);
    const st = await stampOf(f, p);
    const { x, y, turn } = STAMP_AT;
    const lay = (z: CanvasRenderingContext2D, ox: number, oy: number, k: number) => { z.save(); z.translate((x + W / 2 - ox) * k, (y + H / 2 - oy) * k); z.rotate((turn * Math.PI) / 180); z.drawImage(st, (-W / 2) * k, (-H / 2) * k, W * k, H * k); z.restore(); };
    // the stamp, with its shadow
    o.save(); o.shadowColor = "rgb(0 0 0 / .26)"; o.shadowBlur = 2.4 * u; o.shadowOffsetY = 1.2 * u; lay(o, B.x, B.y, u); o.restore();
    if (!p) return out;
    const [onPaper, onStamp] = await Promise.all([mark(p, ink), mark(p, f.image || luminance(f.sky) < 0.14 ? "#fffaf0" : "#1c1a22")]);
    // one press of the postmark, in the ink that reads on each thing it falls on: the stamp's own shape parts them
    const mx = x - 36, my = y - 3, mw = 112, mh = 50, k = 10, both = cv(mw * k, mh * k), b = x2(both), shape = cv(mw * k, mh * k), s = x2(shape);
    s.globalAlpha = 0.74; s.drawImage(onStamp, 0, 0); s.globalAlpha = 1; s.globalCompositeOperation = "destination-in"; lay(s, mx, my, k);
    b.drawImage(onPaper, 0, 0); b.globalCompositeOperation = "destination-out"; lay(b, mx, my, k); b.globalCompositeOperation = "source-over"; b.drawImage(shape, 0, 0);
    o.save(); o.globalAlpha = 0.86; o.translate((mx - B.x + mw * 0.22) * u, (my - B.y + mh / 2) * u); o.rotate((-5 * Math.PI) / 180); o.drawImage(both, -mw * 0.22 * u, (-mh / 2) * u, mw * u, mh * u); o.restore();
    return out;
  }).then((c) => c.toDataURL("image/png"));
}

/** The stamp alone, as a picture. */
export const stampPicture = (f: Face, p?: Postal) => stampOf(f, p).then((c) => c.toDataURL("image/png"));

/** The postmark alone, for a classic stamp (MARK_AT on the front), in the envelope's handwriting. */
export const markPicture = (p: Postal, ink: string) => mark(p, ink).then((c) => c.toDataURL("image/png"));
