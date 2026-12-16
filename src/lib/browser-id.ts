import { nanoid } from "nanoid";

/**
 * This browser, to the pictures it uploads: a random id, made the first time it has one. It says nothing about who
 * it is. With it a picture stays while a draft here shows it, and goes with "Delete everything" even if no letter
 * ever used it. The server keeps only its hash.
 */
const KEY = "me:browser", UPLOADS = "me:uploads", MANY = 300;
let id: string | null = null;

export function browserHeader(): Record<string, string> {
  if (!id) {
    try {
      id = localStorage.getItem(KEY);
      if (!id) localStorage.setItem(KEY, (id = nanoid()));
    } catch { return {}; } // private mode: nothing would be remembered
  }
  return { "x-browser": id };
}

/** File names of what was uploaded from here, the last ones. */
export function uploads(): string[] {
  try {
    const all = JSON.parse(localStorage.getItem(UPLOADS) ?? "[]") as unknown;
    return Array.isArray(all) ? all.filter((n): n is string => typeof n === "string") : [];
  } catch { return []; }
}
const keep = (names: string[]) => { try { if (names.length) localStorage.setItem(UPLOADS, JSON.stringify(names)); else localStorage.removeItem(UPLOADS); } catch {} };
export function uploaded(src: string) {
  const name = src.split("/").pop();
  if (name) keep([...uploads().filter((n) => n !== name), name].slice(-MANY));
  return src;
}
export const forgetUploads = (gone: string[]) => keep(uploads().filter((n) => !gone.includes(n)));
