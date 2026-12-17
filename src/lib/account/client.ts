"use client";

import { useEffect, useSyncExternalStore } from "react";
import { browserHeader, forgetUploads, uploads } from "../browser-id";
import { allDrafts, picturesHere } from "../drafts";
import type { Lang } from "../model";
import { isNative } from "../native";
import { arrived, canGoogle, remember, type Back, type Trip } from "./google";
import { activeTag, getMe, onMe, setMe, type Me } from "./here";

/**
 * The account as the screens see it. Nobody needs one: without it nothing here runs but one question, whether
 * saving is possible at all. What keeps the letters the same (./sync) loads only for those who saved.
 */
export type Passkey = { id: string; at: number };
type Details = { passkeys: Passkey[]; /** They showed it's them a moment ago. */ proved: boolean };
/** How one gets in here, besides passkeys. Not known yet: none. */
export type Ways = { google: boolean; code: boolean };
/** They've just come back from Google. `result` is how it went, once for everybody who asks. */
export type Return = Back & { result: Promise<Entered> };
type State = { on: boolean | null; me: Me | null; details: Details | null; ways: Ways; back: Return | null };
export type EnterError = "bad" | "wrong" | "expired" | "tries" | "soon" | "limit" | "full" | "unreachable" | "failed" | "off" | "code" | "passkey" | "google" | "other";

let state: State = { on: null, me: null, details: null, ways: { google: false, code: false }, back: null };
const listeners = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; listeners.forEach((l) => l()); };

async function ask(path: string, method = "GET", body?: object): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const r = await fetch(`/api/account${path}`, { method, cache: path === "/on" ? "default" : "no-store", ...(body ? { headers: { "content-type": "application/json", ...browserHeader() }, body: JSON.stringify(body) } : {}) }).catch(() => null);
  return { ok: !!r?.ok, status: r?.status ?? 0, data: r && r.status !== 204 ? ((await r.json().catch(() => ({}))) as Record<string, unknown>) : {} };
}
const why = (r: { data: Record<string, unknown> }) => (typeof r.data.error === "string" ? r.data.error : "failed") as EnterError;

const sync = () => import("./sync");

/** Who is signed in, as the server says. */
async function refresh(): Promise<boolean> {
  const me = getMe(), r = await ask(`?was=${me?.tag ?? ""}`);
  if (r.ok) {
    const d = r.data as { tag: string; email: string } & Details;
    if (me?.tag !== d.tag || me.email !== d.email || me.out) setMe({ tag: d.tag, email: d.email });
    set({ on: true, details: { passkeys: d.passkeys, proved: d.proved } });
    return true;
  }
  if (r.status === 410 && me) { (await sync()).clearDevice(me.tag); setMe(null); } // deleted from another device
  else if (r.status === 401 && me && !me.out) setMe({ ...me, out: true });
  set({ details: null, ...(r.status === 503 ? { on: false } : r.status ? { on: true } : {}) });
  return false;
}

/** Its code may not arrive, with no connection or a bad one: it tries again until it does. */
function keepSaving() {
  if (!activeTag()) return;
  sync().then((s) => s.startSync(), () => {
    let again: ReturnType<typeof setTimeout> | undefined = undefined;
    const go = () => { clearTimeout(again); removeEventListener("online", go); keepSaving(); };
    again = setTimeout(go, 30_000);
    addEventListener("online", go);
  });
}

let started = false;
function start() {
  if (started) return;
  started = true;
  onMe(() => set({ me: getMe() }));
  set({ me: getMe() });
  const ways = ask("/on").then((r) => { const w = { google: r.data.google === true && canGoogle(), code: r.data.code === true }; set({ ways: w }); return r.data.on === true && (w.google || w.code || hasPasskeys()); });
  const trip = arrived();
  if (trip) { set({ on: true, back: { ...trip, result: finish(trip) } }); if (getMe()) keepSaving(); return; }
  // without a connection too: it goes on as soon as there is one
  if (getMe()) void refresh().catch(() => {}).then(keepSaving);
  else void ways.then((on) => set({ on }));
}

const none: State = { on: null, me: null, details: null, ways: { google: false, code: false }, back: null };
export function useAccount() {
  useEffect(start, []);
  return useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => state, () => none);
}
/** Keeps saving on the screens that say nothing about the account. */
export function useSaving() {
  useEffect(() => { if (getMe()) start(); }, []);
}

/** In: what is saved comes here. `join`: drafts of this device they said are theirs. */
async function inside(join: string[]) {
  if (!(await refresh())) return;
  const s = await sync();
  s.startSync();
  await s.join(join);
}

export async function askCode(email: string, lang: Lang): Promise<EnterError | null> {
  const r = await ask("/code", "POST", { email, lang });
  return r.ok ? null : why(r);
}
/** `email`: Google's address is somebody's already, and takes a code to it ("code"). `quiet`: they changed their mind. */
export type Entered = { fresh: boolean } | { error: EnterError; email?: string } | { quiet: true };
/** With the code; or without one, right after confirming this same address to send ("code": it does take one). */
export async function enter(email: string, code: string | undefined, join: string[], google?: string): Promise<{ fresh: boolean } | { error: EnterError }> {
  const r = await ask("/session", "POST", { email, code, google });
  if (!r.ok) return { error: why(r) };
  await inside(join);
  return { fresh: r.data.fresh === true };
}

/* ───────────── Google ───────────── */

/** Leaves for Google, if nothing would be lost by leaving. Only answers if it couldn't. */
export async function goToGoogle(trip: Trip, lang: Lang, choose: boolean): Promise<EnterError> {
  const r = await ask("/google", "POST", { back: location.pathname, lang, choose, again: trip.again !== undefined });
  if (!r.ok) return why(r);
  if (!remember(String(r.data.state), trip)) return "failed";
  location.assign(String(r.data.url));
  return new Promise(() => {}); // the page is going; if they come back with the browser's own button, see Enter
}
async function finish(trip: Back): Promise<Entered> {
  if (trip.no) { void refresh(); return { quiet: true }; }
  const r = await ask("/google/finish", "POST", { state: trip.state });
  if (r.ok) { await inside(trip.join); return { fresh: r.data.fresh === true }; }
  void refresh();
  return { error: why(r), email: typeof r.data.email === "string" ? r.data.email : undefined };
}
/** What they came back to is closed. */
export const endReturn = () => { if (state.back) set({ back: null }); };

/* ───────────── Passkeys ───────────── */

/** The apps show the site inside a view that has no passkeys. */
export const hasPasskeys = () => typeof window !== "undefined" && "PublicKeyCredential" in window && !isNative();

/** null: they changed their mind, and there is nothing to say. */
export async function enterWithPasskey(join: string[], google?: string): Promise<{ fresh: boolean } | { error: EnterError } | null> {
  const o = await ask("/passkey/options", "POST", { to: "open" });
  if (!o.ok) return { error: why(o) };
  const { startAuthentication } = await import("@simplewebauthn/browser");
  const signed = await startAuthentication({ optionsJSON: o.data as never }).catch(() => null);
  if (!signed) return null;
  const r = await ask(google ? `/passkey?google=${google}` : "/passkey", "POST", signed);
  if (!r.ok) return { error: "passkey" };
  await inside(join);
  return { fresh: false };
}
/** "again": first they have to show it's them. */
export async function addPasskey(): Promise<"ok" | "no" | "again" | "failed"> {
  const o = await ask("/passkey/options", "POST", { to: "add" });
  if (!o.ok) return o.data.error === "again" ? "again" : "failed";
  const { startRegistration } = await import("@simplewebauthn/browser");
  const signed = await startRegistration({ optionsJSON: o.data as never }).catch(() => null);
  if (!signed) return "no";
  const r = await ask("/passkey", "PUT", signed);
  await refresh();
  return r.ok ? "ok" : "failed";
}
export async function removePasskey(id: string) {
  await ask(`/passkey?id=${encodeURIComponent(id)}`, "DELETE");
  await refresh();
}

/* ───────────── Leaving ───────────── */

/** Signs out. "unsaved": something here isn't in the account yet, and clearing the device would lose it. */
export async function leave({ clear, all }: { clear: boolean; all: boolean }): Promise<"ok" | "unsaved" | "failed"> {
  const me = getMe(), s = await sync();
  if (!me) return "ok";
  if (clear && me.out && !s.allSaved(me.tag)) return "unsaved";
  if (!me.out) {
    await s.syncNow();
    if (clear && !s.allSaved(me.tag)) return "unsaved";
    const r = await ask(`/session?all=${all ? 1 : 0}&clear=${clear ? 1 : 0}`, "DELETE");
    if (!r.ok) return "failed";
  }
  if (clear) forgetHere(me, s);
  setMe(null);
  set({ details: null });
  return "ok";
}
function forgetHere(me: Me, s: Awaited<ReturnType<typeof sync>>) {
  s.clearDevice(me.tag);
  try { localStorage.removeItem("me:host"); } catch {} // their name, address and permission to send
}
/** Deletes everything, on the server and here. Also what was uploaded from here and no draft that stays shows. */
export async function deleteAll(): Promise<"ok" | "left" | "again" | "failed"> {
  const me = getMe(), stay = picturesHere((d) => d.saved?.as !== me?.tag), pictures = uploads().filter((n) => !stay.has(n));
  const r = await ask("", "DELETE", { pictures });
  if (!r.ok) return r.data.error === "again" ? "again" : "failed";
  forgetUploads(pictures);
  if (me) forgetHere(me, await sync());
  setMe(null);
  set({ details: null });
  return r.status === 202 ? "left" : "ok"; // closed; what is left goes by itself
}

/** Letters on this device that are in no account. Those of somebody else's account aren't offered to this one. */
export const loose = () => allDrafts().filter((d) => !d.saved);
