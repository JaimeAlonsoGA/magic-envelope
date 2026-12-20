/** Guests as the host types, pastes or picks them. This all happens on the device. */
import { nanoid } from "nanoid";
import { val } from "./fields";
import type { Guest } from "./model";

export const GUEST_MAX = 1000;
const EMAIL = /[^\s,;:<>()[\]"']+@[^\s,;:<>()[\]"']+\.[^\s,;:<>()[\]"'.]{2,}/g;
const PHONE = /(?:\(?\+|\b)\(?\d[\d\s().\/-]{5,20}\d/;
const DATE = /^(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})(?!\d)/;

/* ───────────── Phones without their country code ───────────── */

/** What a number looks like at home, and the 0 that goes when the country code comes. */
const HOME: Record<string, [code: string, local: RegExp, zero?: true]> = {
  ES: ["34", /^[6789]\d{8}$/], PT: ["351", /^[29]\d{8}$/], FR: ["33", /^0[1-9]\d{8}$/, true], IT: ["39", /^3\d{8,9}$/], DE: ["49", /^0[1-9]\d{8,10}$/, true],
  GB: ["44", /^0[1-9]\d{8,9}$/, true], IE: ["353", /^0\d{8,9}$/, true], BE: ["32", /^0\d{8,9}$/, true], NL: ["31", /^0\d{9}$/, true], CH: ["41", /^0\d{9}$/, true], AT: ["43", /^0\d{9,12}$/, true],
  US: ["1", /^[2-9]\d{9}$/], CA: ["1", /^[2-9]\d{9}$/], BR: ["55", /^[1-9]\d{9,10}$/], MX: ["52", /^[1-9]\d{9}$/], CO: ["57", /^3\d{9}$/], CL: ["56", /^9\d{8}$/], PE: ["51", /^9\d{8}$/],
};
const ZONE: Record<string, string> = {
  "Europe/Madrid": "ES", "Atlantic/Canary": "ES", "Africa/Ceuta": "ES", "Europe/Lisbon": "PT", "Europe/Paris": "FR", "Europe/Rome": "IT", "Europe/Berlin": "DE", "Europe/London": "GB",
  "Europe/Dublin": "IE", "Europe/Brussels": "BE", "Europe/Amsterdam": "NL", "Europe/Zurich": "CH", "Europe/Vienna": "AT", "America/Sao_Paulo": "BR", "America/Mexico_City": "MX",
  "America/Bogota": "CO", "America/Santiago": "CL", "America/Lima": "PE",
};
/** Where this device is, when it says so plainly: its time zone, else a language with its country ("en-GB"). */
export function homeCountry(): string | null {
  const zone = ZONE[Intl.DateTimeFormat().resolvedOptions().timeZone];
  if (zone) return zone;
  const said = (typeof navigator === "undefined" ? [] : navigator.languages ?? []).map((l) => /-([A-Z]{2})$/.exec(l)?.[1]).find((c) => c && c in HOME);
  return said ?? null;
}

/**
 * A phone as WhatsApp needs it, or as it was typed when we can't tell. "600 12 34 56" in Spain is
 * "+34600123456": the full number shows in the list, so the host sees what was understood.
 */
export function toPhone(raw: string, country: string | null): string {
  const whole = val("phone", raw.replace(/^(\+\d+)\s*\(0\)/, "$1"));
  if (whole) return whole;
  const digits = raw.replace(/\D/g, ""), home = country ? HOME[country] : undefined;
  if (home && !raw.trim().startsWith("+")) {
    const [code, local, zero] = home;
    if (local.test(digits)) return `+${code}${zero ? digits.slice(1) : digits}`;
    if (digits.startsWith(code) && local.test(`${zero ? "0" : ""}${digits.slice(code.length)}`)) return `+${digits}`;
  }
  return raw.trim();
}

/* ───────────── Reading what was pasted ───────────── */

const LABEL = /(^|[\s:;,(])(?:e-?mail|correo|mail|tel[eé]fono|t[eé]l[eé]phone|telefono|telefone|telefon|tel|tlf|tfno|m[oó]vil|mobile|cell|handy|phone|whatsapp)\b\.?\s*:?/giu;
const clean = (s: string) => s.replace(/["<>()[\]]+/g, " ").replace(/\s+/g, " ").replace(/^[\s:–—-]+|[\s:–—-]+$/g, "");

type Bit = { name: string; emails: string[]; phone?: string; unread?: boolean };
/** One person's worth of text: "Lucía +34 600 000 000", "Ana <ana@example.com>", "Leo". */
function readBit(text: string, country: string | null): Bit {
  let s = text.replace(/^\s*(?:[-–—•·*▪◦☐☑✓✔]+\s*|\d{1,3}[.)]\s+)/u, "").replace(/\b(?:mailto|tel):/gi, " ");
  const emails = [...new Set((s.match(EMAIL) ?? []).map((e) => e.replace(/\.+$/, "")).filter((e) => val("email", e)))];
  for (const e of emails) s = s.replaceAll(e, " ");
  const found = s.match(PHONE);
  const raw = found && !DATE.test(found[0]) ? s.slice(found.index!, found.index! + found[0].length) : undefined;
  const n = raw?.replace(/\D/g, "").length ?? 0;
  const phone = raw && n >= 7 && n <= 15 ? toPhone(raw, country) : undefined;
  if (phone) s = s.replace(raw!, " ");
  if (phone || emails.length) s = s.replace(LABEL, "$1");
  const name = clean(s);
  // an email with a piece missing, a loose number, or a paragraph: better to ask than to put it on an envelope
  const unread = !!name && (name.includes("@") || /\d{5,}/.test(name) || !/\p{L}/u.test(name) || name.length > 80);
  return { name: unread ? "" : name, emails, phone, unread: unread || (!name && !phone && !emails.length && !!text.trim()) };
}

/** Splits on a separator, but not inside quotes: "García, Ana" <ana@example.com> is one person. */
function cells(line: string, by: RegExp): string[] {
  const out: string[] = [];
  let at = "", quoted = false;
  for (const c of line) {
    if (c === '"') { quoted = !quoted; at += c; } else if (!quoted && by.test(c)) { out.push(at); at = ""; } else at += c;
  }
  return [...out, at];
}

const HEAD: [kind: "surname" | "name" | "email" | "phone", re: RegExp][] = [
  ["surname", /^(?:apellidos?|surname|last ?name|family name|nom de famille|sobrenome|cognome|nachname|familienname)$/i],
  ["name", /^(?:nombres?|nombre completo|invitad[oa]s?|name|names|full ?name|first ?name|guests?|nom|pr[ée]nom|invit[ée]s?|nome|convidad[oa]s?|ospit[ei]|vorname|gast|gäste)$/i],
  ["email", /^(?:e-?mails?|correo(?: electr[oó]nico)?|mail|e-?mail[- ]adresse|adresse e-?mail|email address)$/i],
  ["phone", /^(?:tel[eé]fono|m[oó]vil|tel|tlf|phone(?: number)?|mobile|cell|t[eé]l[eé]phone|portable|telefone|celular|telefono|cellulare|telefon|handy|whatsapp)$/i],
];
const headOf = (c: string) => HEAD.find(([, re]) => re.test(clean(c)))?.[0];

/**
 * Names, emails and phones in whatever order they come: one per line, separated by commas, or rows copied from
 * a spreadsheet. `unread`: the bits that make no sense, as written, so they can be fixed instead of lost.
 */
export function parsePeople(text: string, country: string | null = null): { guests: Guest[]; unread: string[] } {
  const lines = text.replace(/[  ]/g, " ").replace(/[​-‏‪-‮⁠⁦-⁩﻿]/g, "").split(/\r\n?|\n/).filter((l) => l.trim());
  const people: Omit<Guest, "id">[] = [];
  const unread: string[] = [];
  const put = (name: string, phone?: string, email?: string) => people.push({ name: name.slice(0, 80), phone, email });

  const tab = lines.some((l) => l.includes("\t"));
  const by = tab ? /\t/ : lines[0]?.includes(";") ? /;/ : /,/;
  const rows = lines.map((l) => cells(l, by));
  const heads = rows[0]?.map(headOf) ?? [];
  const hasHead = rows.length > 1 && heads.some(Boolean) && rows[0].every((c, i) => !c.trim() || heads[i] || !/[@\d]/.test(c)) && (heads.filter(Boolean).length > 1 || rows[0].length === 1 || tab);
  // rows of the same length, with their contacts in the same columns, are a table even without its header
  const columnsOf = (r: string[]) => r.map((c) => { const b = readBit(c, country); return b.emails.length ? "e" : b.phone ? "p" : c.trim() ? "n" : "-"; }).join("");
  const shape = rows.length > 1 && rows[0].length > 2 && rows.every((r) => r.length === rows[0].length) ? new Set(rows.map(columnsOf)) : null;
  const table = tab || hasHead || (shape?.size === 1 && /^n{2,}[ep]/.test([...shape][0]));

  if (table) {
    for (const r of hasHead ? rows.slice(1) : rows) {
      const bits = r.map((c) => readBit(c, country));
      const col = (k: string) => bits.filter((_, i) => heads[i] === k);
      const first = bits.findIndex((b) => b.emails.length || b.phone);
      const named = hasHead && heads.includes("name") ? [...col("name"), ...col("surname")]
        : bits.slice(0, first > 0 ? first : undefined).filter((b) => b.name).slice(0, first === 0 ? 1 : 3);
      const name = named.map((b) => b.name).filter(Boolean).join(" ");
      const email = bits.flatMap((b) => b.emails)[0], phone = bits.map((b) => b.phone).find(Boolean);
      if (name || email || phone) put(name, phone, email);
      // a cell that isn't one of the columns that matter (a table number, a "yes") is just left out
      const lost = bits.findIndex((b, i) => b.unread && (heads[i] === "email" || heads[i] === "phone" || (!hasHead && r[i].includes("@"))));
      if (lost >= 0 || (!name && !email && !phone)) unread.push(...(lost >= 0 ? [clean(r[lost])] : [r.join(" ").trim()]).filter(Boolean));
    }
  } else {
    for (const line of hasHead ? lines.slice(1) : lines) {
      let open: Omit<Guest, "id"> | null = null; // the person whose contact may come after a comma
      for (const part of cells(line, /[,;]/)) {
        if (!part.trim()) continue;
        const b = readBit(part, country);
        if (b.unread) { unread.push(part.trim()); if (!b.phone && !b.emails.length) continue; }
        if (!b.name && open && ((b.phone && !open.phone) || (b.emails[0] && !open.email))) {
          open.phone ??= b.phone;
          open.email ??= b.emails.shift();
        } else if (b.name || b.phone || b.emails.length) {
          put(b.name, b.phone, b.emails.shift());
          open = people[people.length - 1];
        }
        for (const e of b.emails) put("", undefined, e);
      }
    }
  }
  const { guests } = mergePeople([], people.map((p) => ({ id: nanoid(6), ...p })));
  return { guests, unread };
}

const fold = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").replace(/\s+/g, " ").trim().toLowerCase();
/**
 * Adds people to a list without repeating anyone. The same person: the same contact and no other name, or the
 * same name and no other contact. Two names on one address are two people, and so are two Anas with two phones.
 */
export function mergePeople(list: Guest[], more: Guest[], max = GUEST_MAX): { guests: Guest[]; added: Guest[]; merged: number } {
  const guests = [...list], added: Guest[] = [];
  let merged = 0;
  const key = (g: Guest) => [g.phone && (val("phone", g.phone) ?? g.phone.replace(/\D/g, "")), g.email?.trim().toLowerCase()].filter(Boolean) as string[];
  // what each one is known by, worked out once: lists of hundreds stay quick
  const names = guests.map((x) => fold(x.name)), keys = guests.map(key);
  for (const g of more) {
    const name = fold(g.name), ways = key(g);
    const i = guests.findIndex((_, j) => {
      const n = names[j], w = keys[j];
      const share = w.some((k) => ways.includes(k));
      return share ? !n || !name || n === name : !!name && n === name && (!w.length || !ways.length);
    });
    if (i >= 0) {
      const x = guests[i];
      const next = { ...x, name: x.name.trim() ? x.name : g.name, phone: x.phone || g.phone, email: x.email || g.email };
      guests[i] = next;
      names[i] = fold(next.name);
      keys[i] = key(next);
      const a = added.findIndex((y) => y.id === x.id);
      if (a >= 0) added[a] = next;
      merged++;
    } else if (guests.length < max) {
      guests.push(g);
      names.push(name);
      keys.push(ways);
      added.push(g);
    }
  }
  return { guests, added, merged };
}

/* ───────────── One guest's contact ───────────── */

/** One "phone or email" input mapped onto the guest's typed contact fields. */
export function setContact(g: Guest, raw: string): Guest {
  return /[@\p{L}]/u.test(raw) ? { ...g, email: raw || undefined, phone: undefined } : { ...g, phone: raw || undefined, email: undefined };
}

export const contactOf = (g: Guest) => g.phone ?? g.email ?? "";
/** Who it is on screen: their name, or what we have of them. */
export const labelOf = (g: Guest) => g.name.trim() || contactOf(g).trim();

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
  const country = homeCountry();
  return picked.map((c) => ({
    id: nanoid(6), name: (c.name?.[0] ?? "").trim().slice(0, 80),
    phone: c.tel?.length ? c.tel.map((x) => toPhone(x, country)).find((x) => val("phone", x)) ?? c.tel[0] : undefined,
    email: c.email?.map((x) => val("email", x)).find(Boolean) ?? undefined,
  })).filter((g) => labelOf(g));
}
