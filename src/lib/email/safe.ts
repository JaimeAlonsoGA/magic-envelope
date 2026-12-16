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
/** The name a host signs with. It's read inside an email of ours, so it can't pass for us, a company or somebody's security team. */
export function hostName(raw: string): string | null {
  const s = plain(raw, HOST_NAME_MAX).replace(/["<>@\\,;:()[\]]/g, " ").replace(/\s+/g, " ").trim();
  return /\p{L}/u.test(s) && !pretends(s) ? s : null;
}

/** Letters of other alphabets, and digits, that are read as a Latin one. */
const LOOKS: Record<string, string> = Object.fromEntries(Object.entries({
  a: "аαɑ4", b: "ьвβ8", c: "сϲ", d: "ԁ", e: "еєεҽ3", f: "ƒ", g: "ɡց9", h: "һнհ", i: "іιıї1|!", j: "јϳ", k: "кκ", l: "ӏⅼ", m: "мϻ", n: "пηո", o: "оοօ0", p: "рρ", q: "ԛ", r: "гᴦ", s: "ѕꜱ5$", t: "тτ7", u: "υսц", v: "νѵ", w: "ԝωшա", x: "хχ", y: "уγү", z: "ᴢ2",
}).flatMap(([latin, like]) => [...like].map((c) => [c, latin])));
/** How a word is read at a glance: no accents, no look-alikes, and l the same as i (PayPaI). */
const read = (s: string) => [...s.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")].map((c) => LOOKS[c] ?? c).join("").replaceAll("l", "i");

/** Anywhere in the name, also with spaces or signs in between. Nobody's own name contains them. */
const BRANDS = new RegExp("mag[iy][ck]+env|envelopemag|paypal|amazon|microsoft|netflix|facebook|instagram|whatsapp|mastercard|americanexpress|linkedin|coinbase|binance|revolut|bizum|caixabank|santanderbank|bbva|icloud|appleid|outlook|googlepay|googleteam|mercadopago|mercadolivre|westernunion|poste?italiane|deutschepost|agenciatributaria|hacienda|interpol|europol|tiktok|youtube|spotify|trustwallet|metamask".replaceAll("l", "i"));
/** As a whole word: a surname could contain them. */
const WORDS = new Set(("google gmail paypal ebay dhl fedex ups usps klarna stripe telegram resend vercel "
  + "security seguridad securite seguranca sicurezza sicherheit support soporte suporte supporto assistenza helpdesk kundendienst kundenservice "
  + "admin administrator administrador administrateur amministratore moderator webmaster postmaster noreply mailer system sistema "
  + "billing facturacion facturation faturamento fatturazione verification verificacion verificacao verifica verifizierung "
  + "bank banco banque banca sparkasse police policia polizia polizei official oficial officiel ufficiale offiziell").replaceAll("l", "i").split(" "));

function pretends(name: string): boolean {
  // half Latin, half Cyrillic or Greek inside one word: nobody is called that
  if (name.split(/[^\p{L}\p{M}]+/u).some((w) => [/\p{Script=Latin}/u, /\p{Script=Cyrillic}/u, /\p{Script=Greek}/u, /\p{Script=Armenian}/u, /\p{Script=Cherokee}/u].filter((r) => r.test(w)).length > 1)) return true;
  const seen = read(name), words = seen.split(/[^a-z]+/).filter(Boolean);
  // "S e c u r i t y" is one word too
  return BRANDS.test(words.join("")) || words.some((w) => WORDS.has(w)) || (words.length > 2 && words.every((w) => w.length === 1) && WORDS.has(words.join("")));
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
