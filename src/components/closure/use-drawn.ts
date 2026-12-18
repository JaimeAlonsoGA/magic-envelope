"use client";

import { useMade, type EnvModel } from "../craft";
import { isDrawn, useCharms, usePicture } from "./still";

/**
 * An envelope with the pictures of what closes it: a sticker's, a zip's charms (the server's on a sent letter, drawn
 * here on a draft), and a still of a zip, a ribbon or a foil for where it shows but doesn't open.
 */
export function useDrawn(env: EnvModel, letterId?: string): EnvModel {
  const c = env.closure, src = usePicture(c, letterId), srcs = useCharms(c, letterId);
  const ready = c.type !== "zip" || srcs.every(Boolean);
  const shut = c.type === "zip" ? { ...c, srcs } : c;
  const still = useMade(JSON.stringify(shut), isDrawn(shut) && ready ? () => import("../extras/hand").then((m) => m.stillOf(shut as Parameters<typeof m.stillOf>[0])) : null);
  if (c.type === "sticker") return { ...env, closure: { ...c, src } };
  if (isDrawn(shut)) return { ...env, closure: { ...shut, src: still } };
  return env;
}
