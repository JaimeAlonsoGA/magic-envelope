/**
 * The emails themselves: one fixed layout, drawn with tables and colours only. No pictures, so it looks the
 * same with images off and nothing is fetched when it's opened (which would say that it was). Everything a
 * person wrote goes through `plain` and `esc`; the only links are the invitation and the way out.
 */
import { dateParts } from "../actions";
import { cardTitle } from "../blocks";
import { cardStyle, envelopeOf } from "../envelope";
import { STAMPS } from "../mail";
import type { Card, Lang } from "../model";
import type { FontId } from "../styles";
import { esc, plain } from "./safe";
import { EMAIL_TEXT } from "./text";

/** Mail apps don't load web fonts: the closest face every device already has. */
const SERIF = "Georgia,'Times New Roman',serif", SANS = "'Helvetica Neue',Helvetica,Arial,sans-serif";
const HAND = "'Bradley Hand','Segoe Print','Comic Sans MS',cursive", MONO = "'Courier New',Courier,monospace";
const FACE: Partial<Record<FontId, string>> = { medieval: SERIF, fell: SERIF, playfair: SERIF, cinzel: SERIF, kalam: HAND, courier: MONO, vt323: MONO, pixel: MONO };
const face = (f: FontId) => FACE[f] ?? SANS;

type Out = { subject: string; html: string; text: string };

function page({ lang, title, preview, page, body, foot }: { lang: Lang; title: string; preview: string; page: string; body: string; foot: string }) {
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no"><title>${esc(title)}</title><style>:root{color-scheme:light dark}a{text-decoration:none}@media (prefers-color-scheme:dark){.page{background:#17161b!important}.foot,.foot a{color:#b3ada2!important}}@media (max-width:480px){.pad{padding-left:22px!important;padding-right:22px!important}}</style></head><body class="page" style="margin:0;padding:0;background:${page}"><div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${esc(preview)}</div><table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" style="background:${page}"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">${body}<tr><td class="foot pad" style="padding:20px 32px 8px;font:13px/1.5 ${SANS};color:#6b6458;text-align:center">${foot}</td></tr></table></td></tr></table></body></html>`;
}

export function guestEmail({ card, guest, host, address, kind, link, stop, report, asks }: {
  card: Card; guest: string; host: string; /** Where answers go: the host's own, confirmed. */ address: string; kind: "invite" | "remind"; link: string; stop: string; report: string; asks: boolean;
}): Out {
  const lang = card.lang, t = EMAIL_TEXT[lang], s = cardStyle(card), env = envelopeOf(card, guest);
  const line = (slot: keyof typeof env.slots) => { const x = env.slots[slot]; return x && "text" in x ? plain(x.text, 90) : ""; };
  const name = plain(guest, 60), title = plain(cardTitle(card, guest), 120);
  const date = card.blocks.find((b) => b.type === "date"), place = card.blocks.find((b) => b.type === "place");
  const d = date?.type === "date" ? dateParts(date.start, lang) : null;
  const when = d ? [`${d.weekday}, ${d.date}`, d.time].filter(Boolean).join(" · ") : "";
  const where = place?.type === "place" ? plain([place.name, place.address].filter((x) => x.trim()).join(", "), 120) : "";
  const event = asks || !!when || !!where;
  const lead = kind === "remind" ? t.reminds(host) : event ? t.invites(host) : t.writes(host);
  // in the list of emails it says who it is and what for, in our words: what the letter is called is inside
  const subject = kind === "remind" ? t.subject.remind(host) : event ? t.subject.event(host) : t.subject.letter(host);
  const button = asks ? t.reply : t.open;
  const stampSlot = env.slots["front-tr"];
  const stamp = stampSlot?.kind === "stamp" ? STAMPS[stampSlot.id] : null;
  const rows = ([[t.when, when], [t.where, where]] as const).filter(([, v]) => v);

  const body = `
<tr><td style="background:${env.paper};border-radius:14px 14px 0 0;padding:18px 20px 26px" bgcolor="${env.paper}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td valign="top" style="font:15px/1.4 ${face(s.sign)};color:${env.ink}">${esc(line("front-tl") || host)}</td>
<td valign="top" align="right" width="64">${stamp ? `<table role="presentation" cellpadding="0" cellspacing="0" style="background:#fffdf8;border-radius:3px" bgcolor="#fffdf8"><tr><td style="padding:4px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td aria-hidden="true" align="center" width="44" height="50" bgcolor="${stamp.bg}" style="background:${stamp.bg};border:1px solid ${stamp.ink};font-size:24px;line-height:50px;color:${stamp.ink}">${stamp.motif}</td></tr></table></td></tr></table>` : ""}</td>
</tr><tr><td colspan="2" align="center" style="padding:14px 8px 6px;font:30px/1.2 ${face(s.sign)};color:${env.ink}">${esc(line("front-center") || name)}</td></tr></table>
</td></tr>
<tr><td class="pad" align="center" style="background:${s.paper};border-radius:0 0 14px 14px;padding:30px 36px 34px;color:${s.ink}" bgcolor="${s.paper}">
<p style="margin:0 0 10px;font:16px/1.5 ${SANS};color:${s.ink}">${esc(lead)}</p>
<h1 style="margin:0 0 18px;font:bold 28px/1.25 ${face(s.head)};color:${s.ink}">${esc(title)}</h1>
${rows.map(([k, v]) => `<p style="margin:0 0 6px;font:16px/1.5 ${SANS};color:${s.ink}"><strong>${esc(k)}:</strong> ${esc(v)}</p>`).join("\n")}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px auto 0"><tr><td bgcolor="${s.accent}" style="background:${s.accent};border-radius:999px"><a href="${esc(link)}" style="display:inline-block;padding:14px 30px;font:bold 17px/1.2 ${SANS};color:${s.onAccent};border-radius:999px">${esc(button)}</a></td></tr></table>
</td></tr>`;
  const way = (href: string, text: string) => `<a href="${esc(href)}" style="color:#6b6458;text-decoration:underline">${esc(text)}</a>`;
  const foot = `${esc(t.why(host, address))}<br>${way(stop, t.stop)} &nbsp;·&nbsp; ${way(report, t.report)}`;
  return {
    subject,
    html: page({ lang, title: subject, preview: [lead, when].filter(Boolean).join(" · "), page: "#f3eee3", body, foot }),
    text: [...(name ? [t.hello(name), ""] : []), `${lead}.`, "", title, ...rows.map(([k, v]) => `${k}: ${v}`), "", `${button}:`, link, "", "--", t.why(host, address), `${t.stop}: ${stop}`, `${t.report}: ${report}`].join("\n"),
  };
}

/** Says what the code is for, so nobody reads out the one that opens their account thinking it's for something else. */
export function codeEmail({ code, lang, stop, purpose }: { code: string; lang: Lang; stop: string; purpose: "send" | "account" }): Out {
  const t = EMAIL_TEXT[lang], c = purpose === "account" ? { ...t.code, ...t.enter } : t.code;
  const body = `
<tr><td class="pad" align="center" bgcolor="#ffffff" style="background:#ffffff;border-radius:14px;padding:32px 36px;color:#1e1e1e">
<h1 style="margin:0 0 14px;font:bold 20px/1.3 ${SANS};color:#1e1e1e">${esc(c.title)}</h1>
<p style="margin:0 0 16px;font:bold 38px/1.2 ${MONO};letter-spacing:6px;color:#a3172b">${code}</p>
<p style="margin:0 0 8px;font:16px/1.5 ${SANS};color:#1e1e1e">${esc(c.life)}</p>
<p style="margin:0;font:14px/1.5 ${SANS};color:#6b6458">${esc(c.ignore)}</p>
</td></tr>`;
  const foot = `Magic Envelope<br><a href="${esc(stop)}" style="color:#6b6458;text-decoration:underline">${esc(t.stop)}</a>`;
  return {
    subject: c.subject(code),
    html: page({ lang, title: c.title, preview: c.life, page: "#f3eee3", body, foot }),
    text: [`${c.title}: ${code}`, "", c.life, c.ignore, "", "--", `${t.stop}: ${stop}`].join("\n"),
  };
}

/** "You have a letter": only our words and what the owner called theirs. */
export function noticeEmail({ title, lang, link, stop, to = "owner" }: { title: string; lang: Lang; link: string; stop: string; to?: "owner" | "guest" }): Out {
  const t = { ...EMAIL_TEXT[lang], notice: to === "guest" ? EMAIL_TEXT[lang].answered : EMAIL_TEXT[lang].notice }, about = t.notice.about(plain(title, 80));
  const body = `
<tr><td class="pad" align="center" bgcolor="#ffffff" style="background:#ffffff;border-radius:14px;padding:32px 36px;color:#1e1e1e">
<h1 style="margin:0 0 10px;font:bold 22px/1.3 ${SANS};color:#1e1e1e">${esc(t.notice.title)}</h1>
<p style="margin:0 0 22px;font:16px/1.5 ${SANS};color:#1e1e1e">${esc(about)}</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#a3172b" style="background:#a3172b;border-radius:10px"><a href="${esc(link)}" style="display:inline-block;padding:13px 26px;font:bold 17px/1.2 ${SANS};color:#ffffff;text-decoration:none">${esc(t.notice.open)}</a></td></tr></table>
</td></tr>`;
  const foot = `Magic Envelope<br><a href="${esc(stop)}" style="color:#6b6458;text-decoration:underline">${esc(t.stop)}</a>`;
  return {
    subject: t.notice.title,
    html: page({ lang, title: t.notice.title, preview: about, page: "#f3eee3", body, foot }),
    text: [t.notice.title, about, "", `${t.notice.open}: ${link}`, "", "--", `${t.stop}: ${stop}`].join("\n"),
  };
}
