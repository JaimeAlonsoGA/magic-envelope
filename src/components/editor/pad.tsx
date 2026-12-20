"use client";

import { Trash2, Undo2 } from "lucide-react";
import { useState, type PointerEvent } from "react";
import { POINTS_MAX, STROKES_MAX, type Stroke } from "@/lib/closure/model";
import { useUI } from "@/lib/locale";

const focusRing = "focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet";

/** A heart with a face, so a drawing never starts blank: the first line drawn takes its place. */
export const DOODLE: Stroke[] = [
  Array.from({ length: 33 }, (_, i) => { const t = (i / 32) * Math.PI * 2; return [+(0.5 + 0.416 * Math.sin(t) ** 3).toFixed(3), +(0.47 - 0.026 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))).toFixed(3)]; }),
  [[0.38, 0.38], [0.38, 0.45]], [[0.62, 0.38], [0.62, 0.45]], Array.from({ length: 9 }, (_, i) => [+(0.38 + i * 0.03).toFixed(3), +(0.56 + 0.07 * Math.sin((i / 8) * Math.PI)).toFixed(3)]),
];

/** Draw with a finger or a mouse: every line is already the sticker, or the stamp. */
export function Pad({ strokes, color, set }: { strokes: Stroke[]; color: string; set: (s: Stroke[]) => void }) {
  const ui = useUI();
  const [line, setLine] = useState<Stroke | null>(null);
  const mine = strokes === DOODLE || JSON.stringify(strokes) === JSON.stringify(DOODLE) ? [] : strokes;
  const full = mine.length >= STROKES_MAX || mine.flat().length >= POINTS_MAX - 60;
  const at = (e: PointerEvent<SVGSVGElement>): Stroke[number] => {
    const r = e.currentTarget.getBoundingClientRect(), k = (v: number) => +Math.min(1, Math.max(0, v)).toFixed(3);
    return [k((e.clientX - r.left) / r.width), k((e.clientY - r.top) / r.height)];
  };
  const end = () => { if (line) { setLine(null); set([...mine, line]); } };
  return (
    <div className="flex items-end justify-center gap-1">
      <svg viewBox="0 0 1 1" role="img" aria-label={ui.closure.drawHere} className="h-44 w-44 cursor-crosshair touch-none select-none rounded-xl border-2 border-dashed border-ink/25 bg-bg"
        onPointerDown={(e) => { if (full || e.button) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setLine([at(e)]); }}
        onPointerMove={(e) => {
          const p = at(e);
          setLine((s) => (s && s.length < 60 && Math.hypot(p[0] - s[s.length - 1][0], p[1] - s[s.length - 1][1]) > 0.018 ? [...s, p] : s));
        }} onPointerUp={end} onPointerCancel={end}>
        {(line ? [...mine, line] : mine.length ? mine : strokes).map((s, i) => (
          <path key={i} d={`M${s.map((p) => p.join(" ")).join("L")}${s.length < 2 ? "h.001" : ""}`} fill="none" stroke={color} strokeOpacity={line || mine.length ? 1 : 0.25} strokeWidth=".075" strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
      <button type="button" aria-label={ui.undo} title={ui.undo} disabled={!mine.length} onClick={() => set(mine.length > 1 ? mine.slice(0, -1) : DOODLE)} className={`grid h-11 w-11 place-items-center rounded-lg hover:bg-ink/5 disabled:opacity-30 ${focusRing}`}><Undo2 size={18} /></button>
      <button type="button" aria-label={ui.closure.clear} title={ui.closure.clear} disabled={!mine.length} onClick={() => set(DOODLE)} className={`grid h-11 w-11 place-items-center rounded-lg text-wax hover:bg-ink/5 disabled:opacity-30 ${focusRing}`}><Trash2 size={18} /></button>
    </div>
  );
}

