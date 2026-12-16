/**
 * Seal marks: solid silhouettes on a 24×24 grid, centred and of even visual weight, so they press
 * into wax like a real die (stroked line icons look flat in wax). Plain SVG as text, with no colour of
 * their own: the browser and the server both press them (lib/closure).
 */
import type { SealIcon } from "./craft";

const poly = (...pts: [number, number][]) => `<path d="M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z"/>`;

/** n-pointed star around (cx, cy). */
const star = (n: number, cx: number, cy: number, R: number, r: number) =>
  poly(...Array.from({ length: n * 2 }, (_, i): [number, number] => {
    const a = (i * Math.PI) / n - Math.PI / 2;
    const rad = i % 2 ? r : R;
    return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
  }));

/** Rotated copies of one shape around the centre. */
const around = (n: number, el: string) =>
  Array.from({ length: n }, (_, k) => `<g transform="rotate(${(360 / n) * k} 12 12)">${el}</g>`).join("");

const flute = '<path d="M-2.4 0h4.8l-.6 6.4a1.9 1.9 0 0 1-1.3 1.6v5.6H2.2v1.5h-4.4V13.6h1.7V8a1.9 1.9 0 0 1-1.3-1.6Z"/>';

export const SEAL_SVG: Record<SealIcon, string> = {
  heart: '<path d="M12 21.2C11.3 20.7 2 14.6 2 8.6 2 5.5 4.4 3 7.4 3c1.9 0 3.5 1 4.6 2.5C13.1 4 14.7 3 16.6 3 19.6 3 22 5.5 22 8.6c0 6-9.3 12.1-10 12.6Z"/>',
  // engagement ring: a band with a cut stone on top
  ring: '<path fill-rule="evenodd" d="M12 7.8a7 7 0 1 1 0 14 7 7 0 0 1 0-14Zm0 2.1a4.9 4.9 0 1 0 0 9.8 4.9 4.9 0 0 0 0-9.8Z"/>' + poly([9, 5], [10.4, 2.6], [13.6, 2.6], [15, 5], [12, 9]),
  cake: '<rect x="3.5" y="14" width="17" height="7.5" rx="1.4"/><rect x="6" y="9" width="12" height="5.6" rx="1.2"/><rect x="11.2" y="5" width="1.6" height="4.2" rx=".5"/><path d="M12 1.4c1.3 1.5 1.5 2.5 1 3.1-.5.6-1.5.6-2 0-.5-.6-.3-1.6 1-3.1Z"/>',
  // two flutes clinking
  cheers: `<g transform="translate(8.6 4.5) rotate(-14)">${flute}</g><g transform="translate(15.4 4.5) rotate(14)">${flute}</g>` + star(4, 12, 2.6, 2.2, 0.7),
  balloon: '<ellipse cx="12" cy="9.2" rx="6.4" ry="7.4"/><path d="M10.9 16.3h2.2l-1.1 1.7Z"/><path d="M11.7 18c-1 1.7 1 2.6 0 4.6h.7c1-2-1-2.9 0-4.6Z"/>',
  // box and lid split by the ribbon, with a bow
  gift: '<rect x="4" y="11.5" width="7.2" height="9.5" rx=".9"/><rect x="12.8" y="11.5" width="7.2" height="9.5" rx=".9"/><rect x="3" y="7.8" width="8.2" height="3" rx=".7"/><rect x="12.8" y="7.8" width="8.2" height="3" rx=".7"/><path d="M12 7.6C9.7 3.5 5.8 3.7 6 5.9c.2 1.7 3.4 1.8 6 1.7Zm0 0c2.3-4.1 6.2-3.9 6-1.7-.2 1.7-3.4 1.8-6 1.7Z"/>',
  // graduation cap with tassel
  cap: poly([12, 3.2], [23, 8.6], [12, 14], [1, 8.6]) + '<path d="M5.6 11.2v4.3c0 1.9 2.9 3.4 6.4 3.4s6.4-1.5 6.4-3.4v-4.3L12 14.4Z"/><rect x="20.1" y="8.6" width="1.3" height="7" rx=".5"/><ellipse cx="20.75" cy="16.4" rx="1.3" ry="1.6"/>',
  // beamed eighth notes
  note: '<ellipse cx="6.6" cy="18" rx="3.1" ry="2.4" transform="rotate(-18 6.6 18)"/><ellipse cx="16.6" cy="15.8" rx="3.1" ry="2.4" transform="rotate(-18 16.6 15.8)"/><rect x="8.4" y="5.4" width="1.6" height="12.4"/><rect x="18.4" y="3.2" width="1.6" height="12.4"/>' + poly([8.4, 5.4], [20, 2.8], [20, 5.6], [8.4, 8.2]),
  star: star(5, 12, 12.8, 10.4, 4.3),
  sparkle: '<path d="M12 1.8c.9 6.3 3.9 9.3 10.2 10.2-6.3.9-9.3 3.9-10.2 10.2-.9-6.3-3.9-9.3-10.2-10.2C8.1 11.1 11.1 8.1 12 1.8Z"/>',
  moon: '<path d="M13.2 2.4a7.4 7.4 0 0 0 8.4 9.6A9.8 9.8 0 1 1 13.2 2.4Z"/>',
  sun: '<circle cx="12" cy="12" r="4.6"/>' + around(8, '<rect x="11.1" y="1.4" width="1.8" height="4.4" rx=".9"/>'),
  // six petals around a separate heart
  flower: around(6, '<ellipse cx="12" cy="5.6" rx="2.9" ry="3.9"/>') + '<circle cx="12" cy="12" r="2.4"/>',
  // dragon eye: an almond with a slit pupil cut out of the wax
  dragon: '<path fill-rule="evenodd" d="M1.6 13.4C4.4 7.6 8.6 5.2 12 5.8c3.4-.6 7.6 1.8 10.4 7.6C19.6 18.6 15.4 20.6 12 20c-3.4.6-7.6-1.4-10.4-6.6ZM12 8.2c.85 0 1.35 1.7 1.35 4.2s-.5 4.2-1.35 4.2-1.35-1.7-1.35-4.2.5-4.2 1.35-4.2Z"/>',
  // </> — two chevrons and a slash, thick enough to read in wax
  code: '<path d="M9.4 4.6 2.8 12l6.6 7.4 2.1-1.9L6.4 12l5.1-5.5Z"/><path d="M14.6 4.6 21.2 12l-6.6 7.4-2.1-1.9L17.6 12l-5.1-5.5Z"/><path d="M13.8 3.6 10.2 20.2h-2.1L11.7 3.6Z"/>',
  snowflake: around(6, '<rect x="11.2" y="1.6" width="1.6" height="10.4" rx=".8"/><rect x="11.2" y="3.2" width="1.4" height="4.2" rx=".7" transform="rotate(42 12 5.6)"/><rect x="11.4" y="3.2" width="1.4" height="4.2" rx=".7" transform="rotate(-42 12 5.6)"/>'),
  tree: poly([12, 1.8], [16.8, 8.2], [14.7, 8.2], [18.9, 13.8], [16.3, 13.8], [20.6, 19.4], [3.4, 19.4], [7.7, 13.8], [5.1, 13.8], [9.3, 8.2], [7.2, 8.2]) + '<rect x="10.7" y="19.4" width="2.6" height="3" rx=".5"/>',
  crown: poly([2.6, 7.6], [7.3, 11.4], [12, 4.8], [16.7, 11.4], [21.4, 7.6], [19.5, 17.4], [4.5, 17.4]) + '<rect x="4.5" y="18.5" width="15" height="2.4" rx=".8"/><circle cx="2.6" cy="6.4" r="1.4"/><circle cx="12" cy="3.4" r="1.4"/><circle cx="21.4" cy="6.4" r="1.4"/>',
};
