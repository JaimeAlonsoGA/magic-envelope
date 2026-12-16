/** Postage stamps. On their own because the model checks their names before anything else is loaded. */

export const STAMPS = {
  love: { motif: "💌", bg: "#ffd6e0", ink: "#9b2c4b", value: "1" },
  rose: { motif: "🌹", bg: "#f6d2cb", ink: "#7a2a22", value: "2" },
  dove: { motif: "🕊️", bg: "#d4e5f7", ink: "#2c4f78", value: "1" },
  castle: { motif: "🏰", bg: "#ecdfc2", ink: "#6b4b22", value: "3" },
  moon: { motif: "🌙", bg: "#262c52", ink: "#f2d58a", value: "5" },
  cake: { motif: "🎂", bg: "#fde3b6", ink: "#8a4b12", value: "1" },
  sunflower: { motif: "🌻", bg: "#fff0a6", ink: "#7a5b00", value: "2" },
  shell: { motif: "🐚", bg: "#f9e2d4", ink: "#8a4b33", value: "1" },
  butterfly: { motif: "🦋", bg: "#d9f2e6", ink: "#1f6b4a", value: "2" },
  star: { motif: "⭐", bg: "#1f2a44", ink: "#ffd66b", value: "5" },
  key: { motif: "🗝️", bg: "#1a1816", ink: "#d4b26a", value: "10" },
  rocket: { motif: "🚀", bg: "#1d1d29", ink: "#c4b5fd", value: "∞" },
  disco: { motif: "🪩", bg: "#4a0e6b", ink: "#ffe45e", value: "80" },
  invader: { motif: "👾", bg: "#8bac0f", ink: "#0f380f", value: "8" },
} as const;
export type StampId = keyof typeof STAMPS;
export const STAMP_IDS = Object.keys(STAMPS) as StampId[];
