/** Guests as the host types or pastes them. Phones and emails never leave this device. */
import { nanoid } from "nanoid";
import { val } from "./fields";
import type { Guest } from "./model";

export const GUEST_MAX = 1000;
const EMAIL = /[^\s,;<>()]+@[^\s,;<>()]+\.[^\s,;<>()]{2,}/;
const PHONE = /(?:\+|\b)\d[\d\s().-]{5,18}\d/;

/**
 * "Lucía, +34 600 000 000", "Tom tom@mail.com" or just "Leo". A number without its country code is kept
 * as typed, so the list can point at it instead of losing it.
 */
export function parseGuest(line: string): Guest | null {
  const email = line.match(EMAIL)?.[0];
  const rest = email ? line.replace(email, " ") : line;
  const phone = rest.match(PHONE)?.[0];
  const name = (phone ? rest.replace(phone, " ") : rest).replace(/[\t;,<>()"]+/g, " ").replace(/\s+/g, " ").replace(/^[-•·*\s]+|[-:\s]+$/g, "");
  if (!name) return null;
  return { id: nanoid(6), name: name.slice(0, 80), phone: phone ? val("phone", phone) ?? phone.trim() : undefined, email };
}

export function parseList(text: string) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const guests = lines.map(parseGuest).filter((g): g is Guest => !!g);
  return { guests, skipped: lines.length - guests.length };
}

/** One "phone or email" input mapped onto the guest's typed contact fields. */
export function setContact(g: Guest, raw: string): Guest {
  const v = raw;
  return v.includes("@") ? { ...g, email: v || undefined, phone: undefined } : { ...g, phone: v || undefined, email: undefined };
}

export const contactOf = (g: Guest) => g.phone ?? g.email ?? "";

/** How this guest can be reached, if what's written can be used. */
export function channelOf(g: Guest): { via: "whatsapp" | "email"; to: string } | null {
  const phone = val("phone", g.phone), email = val("email", g.email);
  return phone ? { via: "whatsapp", to: phone } : email ? { via: "email", to: email } : null;
}

/* ───────────── The phone's contacts (Chrome on Android) ───────────── */

type ContactsApi = { select: (props: string[], opts: { multiple: boolean }) => Promise<{ name?: string[]; tel?: string[]; email?: string[] }[]> };
const api = () => (typeof navigator !== "undefined" && "contacts" in navigator ? (navigator as unknown as { contacts: ContactsApi }).contacts : null);
export const hasContacts = () => !!api();

export async function pickContacts(): Promise<Guest[]> {
  const picked = (await api()?.select(["name", "tel", "email"], { multiple: true }).catch(() => [])) ?? [];
  return picked.filter((c) => c.name?.[0]?.trim()).map((c) => ({
    id: nanoid(6), name: c.name![0].trim().slice(0, 80),
    phone: c.tel?.map((x) => val("phone", x)).find(Boolean) ?? c.tel?.[0],
    email: c.email?.map((x) => val("email", x)).find(Boolean) ?? undefined,
  }));
}
