/**
 * What a person typed, made fit to go inside an email we sign: plain words only. Mail apps turn anything that
 * looks like an address, a web page or a phone into a link by themselves, and the only link an email of ours
 * may carry is the invitation.
 */

/** One line, no control or direction-changing characters, nothing a mail app would turn into a link. */
export function plain(text: string, max: number): string {
  const s = text.normalize("NFKC")
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, (c) => (c === "‍" ? c : " ")) // the joiner keeps compound emoji whole
    .replace(/[a-z][a-z0-9+.-]*:\/\/+/giu, " ") // https://
    .replace(/\b(?:mailto|tel|sms|javascript|data):/giu, " ")
    .replace(/[.。｡](?=[\p{L}\p{N}_-]*\p{L})/gu, ". ") // evil.com → evil. com; "Sr.Juan" reads better too
    .replace(/(?<!\d)\+?\d(?:[\s().-]*\d){8,}/gu, " ") // a phone to call
    .replace(/\s+/g, " ").trim();
  const chars = [...s];
  return chars.length > max ? `${chars.slice(0, max - 1).join("").trimEnd()}…` : s;
}

export const HOST_NAME_MAX = 40;
/** The name a host signs with. It sits in the From header, so nothing that could end or fake it. */
export function hostName(raw: string): string | null {
  const s = plain(raw, HOST_NAME_MAX).replace(/["<>@\\,;:()[\]]/g, " ").replace(/\s+/g, " ").trim();
  return /\p{L}/u.test(s) && !/magic\s*envelope/i.test(s) ? s : null;
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A single, ordinary address, lower case. Anything exotic enough to carry a second one is turned away. */
export function address(raw: string | undefined): string | null {
  const s = raw?.trim().toLowerCase() ?? "";
  if (s.length > 254 || s.includes("..")) return null;
  return /^[a-z0-9!#$%&'*+/=?^_`{|}~-][a-z0-9.!#$%&'*+/=?^_`{|}~-]{0,63}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/.test(s) && !s.includes(".@") ? s : null;
}

/** The mailbox behind an address: ana+x@ is ana@, and Gmail ignores dots. Opting out covers all of them. */
export function mailbox(addr: string): string {
  const at = addr.lastIndexOf("@");
  let user = addr.slice(0, at).split("+")[0] || addr.slice(0, at);
  const domain = addr.slice(at + 1).replace(/^googlemail\.com$/, "gmail.com");
  if (domain === "gmail.com") user = user.replaceAll(".", "");
  return `${user}@${domain}`;
}
