import type { CSSProperties } from "react";
/** The app's buttons and words laid over the colour behind a letter. */
export const over = (ink: string) => ({ color: ink, "--over": ink, "--ink": ink, "--muted": ink, "--violet": ink, "--violet-soft": `color-mix(in srgb, ${ink} 24%, transparent)` }) as CSSProperties;
