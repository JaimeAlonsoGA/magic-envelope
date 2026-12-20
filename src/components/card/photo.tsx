import type { CSSProperties, Ref } from "react";
import { ASPECT, WIDTH, framed, sizeOf } from "@/lib/framing";
import type { BlockOf } from "@/lib/model";

type Framing = Pick<BlockOf<"image">, "shape" | "size" | "focus" | "zoom">;

/**
 * A photo as the letter shows it: its shape, its size, and held where it was framed (lib/framing.ts). The same in the
 * editor, on the guest's page and in every image of the letter, since they all draw it with this.
 * `width` replaces the letter's own width (the editor's thumbnail and framing view).
 */
export function Photo({ b, src, width, className = "", style, imgRef, onLoad }: {
  b: Framing; src: string; width?: string; className?: string; style?: CSSProperties; imgRef?: Ref<HTMLImageElement>; onLoad?: (img: HTMLImageElement) => void;
}) {
  const round = b.shape === "round", aspect = ASPECT[b.shape];
  const w = width ?? `${WIDTH[round ? "round" : "other"][sizeOf(b)]} max-w-full`;
  return (
    <div data-photo className={`mx-auto overflow-hidden bg-black/5 ${round ? "rounded-full" : "rounded-sm"} ${w} ${className}`}
      style={{ ...(aspect ? { aspectRatio: String(aspect) } : {}), ...style }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={imgRef} src={src} alt="" decoding="async" draggable={false} onLoad={(e) => onLoad?.(e.currentTarget)}
        className={`block w-full select-none ${aspect ? "h-full object-cover" : "h-auto"}`} style={framed(b)} />
    </div>
  );
}
