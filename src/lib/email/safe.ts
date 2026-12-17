/**
 * What a person typed, made fit to go inside an email we sign: plain words only. Mail apps turn anything that
 * looks like an address, a web page or a phone into a link by themselves, and the only link an email of ours
 * may carry is the invitation.
 */

/** One line, no control or direction-changing characters, nothing a mail app would turn into a link. */
export function plain(text: string, max: number): string {
  const s = text.normalize("NFKC")
    .replace(/(?<![\p{Extended_Pictographic}\p{Emoji_Modifier}️])‍|‍(?!\p{Extended_Pictographic})/gu, "") // the joiner keeps compound emoji whole; inside a word it only hides an address
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]|(?!‍)\p{Cf}/gu, " ")
    .replace(/[a-z][a-z0-9+.-]*:\/\/+/giu, " ") // https://
    .replace(/\b(?:mailto|tel|sms|javascript|data):/giu, " ")
    .replace(/(?<![\d.])\d{1,3}(?:[.。｡]\d{1,3}){3}(?![\d.]*\d)(?::\d+)?(?:\/\S*)?/gu, " ") // 1.2.3.4/login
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

/*
 * A name is compared word by word, and as runs of words put together ("Pay Pal", "S e c u r i t y"), never as any
 * piece of it: Ana Mazón isn't Amazon, and Eric Loud isn't iCloud. What is compared is how it's read at a glance.
 */
const list = (s: string) => new Set(s.replaceAll("l", "i").trim().split(/\s+/));

/** Nobody is called this. Wherever it is in the name, also in pieces. */
const BRANDS = list(`paypal amazon microsoft netflix facebook instagram whatsapp mastercard americanexpress linkedin coinbase binance revolut
  bizum caixabank lacaixa bbva icloud appleid applepay outlook googlepay googleteam gmail google hotmail mercadopago mercadolivre mercadolibre westernunion posteitaliane
  deutschepost deutschebank commerzbank postbank unicredit intesasanpaolo bnpparibas creditagricole societegenerale labanquepostale lloydsbank barclays hsbc openbank
  bancosantander santanderbank bancodobrasil bancosabadell kutxabank unicaja abanca nubank bradesco itau
  agenciatributaria receitafederal seguridadsocial guardiacivil policianacional policialocal agenziaentrate finanzamt impotsgouv hmrc
  interpol europol dgt tiktok youtube spotify trustwallet metamask telegram ebay dhl fedex usps klarna stripe resend vercel wallapop vinted aliexpress mercadona
  correosexpress bancocorreos verizon paysafecard docusign dropbox airbnb`);
/** Jobs nobody has as a name. Wherever they are too. */
const ROLES = list(`security seguridad securite seguranca sicurezza sicherheit support soporte suporte supporto assistenza helpdesk kundendienst kundenservice
  customerservice customercare atencionalcliente atencioncliente servicioalcliente atendimentoaocliente serviceclient servizioclienti serviciotecnico
  admin administrator administrador administrateur amministratore moderator webmaster postmaster noreply system sistema
  billing facturacion facturation faturamento fatturazione verification verificacion verificacao verifica verifizierung
  official oficial officiel ufficiale offiziell`);
/** What an institution is called and a person can be too (José Banco, Marc Banks, Apple Martin): only as the first word, or on its own. */
const FIRST = list(`bank banco banque banca sparkasse police policia polizia polizei ministerio ministero ministere ayuntamiento correos mailer`);
/** Surnames and ordinary words that are also companies: only as the whole name. */
const ALONE = list(`apple visa santander chase booking orange vodafone movistar ups post poste laposte amex ing iberia renfe sabadell zara ikea lidl uber bolt signal discord steam twitter zoom`);
/** The tax office. Hacienda is a surname too. */
const HACIENDA = new RegExp("^hacienda(?:$|publica|tributaria|foral|estatal|espan|autonomica|municipal|local|aviso|alerta|info|notific|renta|devoluc|reembols|online|digital|sede|gob$|gobes$|es$)".replaceAll("l", "i"));
const ARTICLES = list("el la los las le les il lo i der die das the o a os as tu su mi your my our deine ihre votre ton il tuo suo seu sua il");
/** "Security team": the word after doesn't make it a person. */
const AROUND = "(?:team|center|centre|centro|desk|service|servicio|servizio|department|dept|equipo|staff|alert|alerts|info|online|help)";
const OURS = /^mag[iy][ck]+env/;
const COMPOUND = new RegExp(`^(?:${AROUND})?(?:${[...ROLES, ...BRANDS].join("|")})${AROUND}$|^${AROUND}(?:${[...ROLES].join("|")})$`.replaceAll("l", "i"));

function pretends(name: string): boolean {
  // half Latin, half Cyrillic or Greek inside one word: nobody is called that
  if (name.split(/[^\p{L}\p{M}]+/u).some((w) => [/\p{Script=Latin}/u, /\p{Script=Cyrillic}/u, /\p{Script=Greek}/u, /\p{Script=Armenian}/u, /\p{Script=Cherokee}/u].filter((r) => r.test(w)).length > 1)) return true;
  const words = read(name).split(/[^a-z]+/).filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    let run = "";
    for (let j = i; j < words.length; j++) {
      run += words[j];
      if (OURS.test(run) || BRANDS.has(run) || ROLES.has(run) || COMPOUND.test(run)) return true;
    }
  }
  const said = words.length > 1 && ARTICLES.has(words[0]) ? words.slice(1) : words, all = said.join("");
  return FIRST.has(said[0] ?? "") || FIRST.has(all) || ALONE.has(all) || HACIENDA.test(all);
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
