import { mergePeople, parsePeople, toPhone } from "@/lib/guests";
import { caps, give, left, take, type Tally } from "@/lib/email/limits";
import { address, hostName, mailbox, plain } from "@/lib/email/safe";
import { guestEmail } from "@/lib/email/template";
import { LANGS } from "@/lib/model";
import { expect, party, test } from "./helpers";

/** Rules without a screen: once is enough, whatever the width. */
test.beforeEach(({}, info) => test.skip(info.project.name !== "1280", "doesn't depend on the width"));

const read = (text: string, country: string | null = "ES") => {
  const r = parsePeople(text, country);
  return { people: r.guests.map((g) => [g.name, g.phone, g.email].filter(Boolean).join(" | ")), unread: r.unread };
};

test("messy lists: whatever people paste", () => {
  const cases: [text: string, people: string[], unread?: string[], country?: string | null][] = [
    ["Leo, Martina,Hugo", ["Leo", "Martina", "Hugo"]],
    ["1. Leo\n2) Martina\n• Hugo\n- Ana García\n☐ Luis", ["Leo", "Martina", "Hugo", "Ana García", "Luis"]],
    ["Hugo, hugo@example.com\nLucía +34 600 000 002\n\n  \nPaco 600 123 456", ["Hugo | hugo@example.com", "Lucía | +34600000002", "Paco | +34600123456"]],
    ["Leo, +34 600 000 001, Marta, marta@example.com", ["Leo | +34600000001", "Marta | marta@example.com"]],
    ["\"García, Ana\" <ana@example.com>; Luis Gil <luis@example.com>;", ["García, Ana | ana@example.com", "Luis Gil | luis@example.com"]],
    ["ana@example.com luis@example.com", ["ana@example.com", "luis@example.com"]],
    ["mailto:ana@example.com", ["ana@example.com"]],
    ["Ana: ana@example.com\nTel: 600 000 003", ["Ana | ana@example.com", "+34600000003"]],
    ["+34 600 000 004", ["+34600000004"]],
    ["(+34) 600-00-00-05 Eva", ["Eva | +34600000005"]],
    ["Eva 15/03/2031", ["Eva 15/03/2031"]],
    ["0034600000006 Eva", ["Eva | +34600000006"]],
    // spreadsheets
    ["Nombre\tApellidos\tEmail\tTeléfono\tMesa\nAna\tGarcía\tana@example.com\t600 000 007\t4\nLuis\tGil\t\t600000008\t12", ["Ana García | +34600000007 | ana@example.com", "Luis Gil | +34600000008"]],
    ["Ana\tGarcía\tana@example.com\tMesa 4\nLuis\tGil\tluis@example.com\tMesa 5", ["Ana García | ana@example.com", "Luis Gil | luis@example.com"]],
    ["name,email,phone\nAna,ana@example.com,\nLuis,,+34600000009", ["Ana | ana@example.com", "Luis | +34600000009"]],
    ["Ana;García;ana@example.com\nLuis;Gil;luis@example.com", ["Ana García | ana@example.com", "Luis Gil | luis@example.com"]],
    ["Nombre\nAna\nLuis", ["Ana", "Luis"]],
    // only what can't be read is left
    ["Leo\nana@example\n12345\n???", ["Leo"], ["ana@example", "12345", "???"]],
    ["", []],
    // without knowing the country, the number stays as typed for the host to finish
    ["Paco 600 123 456", ["Paco | 600 123 456"], [], null],
    ["Tom 07700 900123", ["Tom | +447700900123"], [], "GB"],
    ["Léa 06 00 00 00 01", ["Léa | +33600000001"], [], "FR"],
    ["‎Rita Gil‬ 600 000 010", ["Rita Gil | +34600000010"]],
  ];
  for (const [text, people, unread = [], country] of cases) {
    const r = read(text, country === undefined ? "ES" : country);
    expect(r, JSON.stringify(text)).toEqual({ people, unread });
  }
});

test("nobody twice, and nobody lost", () => {
  expect(read("Ana\nana\nÁna, ana@example.com\nANA").people).toEqual(["Ana | ana@example.com"]);
  expect(read("ana@example.com\nAna, ANA@example.com").people).toEqual(["Ana | ana@example.com"]);
  // a shared address and a shared name are still two people
  expect(read("Luis, casa@example.com\nMarta, casa@example.com").people).toHaveLength(2);
  expect(read("Ana 600000001\nAna 600000002").people).toHaveLength(2);
  const r = mergePeople([{ id: "ana001", name: "Ana" }], [{ id: "new001", name: "ana", phone: "+34600000001" }, { id: "new002", name: "Leo" }]);
  expect(r.guests).toEqual([{ id: "ana001", name: "Ana", phone: "+34600000001", email: undefined }, { id: "new002", name: "Leo" }]);
  expect([r.added.length, r.merged]).toEqual([1, 1]);
  expect(toPhone("+44 (0)7700 900123", null)).toBe("+447700900123");
});

test("daily limits hold for everyone at once", () => {
  const who = { kind: "guest" as const, host: "h", card: "c", ip: "i" };
  const c = caps(100);
  expect(c).toEqual({ all: 100, known: 10, enter: 20, guests: 70, host: 60, card: 60, ip: 70, codes: 15, notices: 10, noticeIp: 2, codeIp: 6, knownIp: 3 });
  const one = take({}, who, Array.from({ length: 70 }, (_, i) => `p${i}`), 100);
  expect(one.ok.filter(Boolean)).toHaveLength(60);
  expect(left(one.tally, who, 100)).toBe(0);
  // another host elsewhere gets what's left for invitations, not more
  const two = take(one.tally, { kind: "guest", host: "h2", card: "c2", ip: "i2" }, Array.from({ length: 70 }, (_, i) => `q${i}`), 100);
  expect(two.ok.filter(Boolean)).toHaveLength(10);
  // and people still get in: codes have a part of their own, and browsers where they already did, another
  const codes = (kind: "enter" | "known", n: number, from: Tally) => { let t = from; return { ok: Array.from({ length: n }, (_, i) => { const r = take(t, { kind, ip: `x${i}` }, [`z${i}`], 100); t = r.tally; return r.ok[0]; }).filter(Boolean).length, get tally() { return t; } }; };
  const strangers = codes("enter", 50, two.tally);
  expect(strangers.ok).toBe(20);
  expect(codes("known", 50, strangers.tally).ok).toBe(10);
  expect(left(give(one.tally, who, ["p0", "p1"], 100), who, 100)).toBe(2);
  // notices to owners have a small part, and one owner a few a day
  let seen = {};
  const told = (to: string, ip: string) => { const r = take(seen, { kind: "notice", ip }, [to], 100); seen = r.tally; return r.ok[0]; };
  expect(Array.from({ length: 12 }, (_, i) => told("owner", `o${i}`)).filter(Boolean)).toHaveLength(8);
  expect(Array.from({ length: 12 }, (_, i) => told(`w${i}`, `o${20 + i}`)).filter(Boolean)).toHaveLength(2);
  // one person can't be flooded from many invitations
  let t = {};
  const got = Array.from({ length: 6 }, (_, i) => { const r = take(t, { kind: "guest", host: `h${i}`, card: `c${i}`, ip: `i${i}` }, ["victim"], 1000); t = r.tally; return r.ok[0]; });
  expect(got).toEqual([true, true, true, true, false, false]);
});

test("what people write can't add links, headers or markup to an email", () => {
  expect(plain("Entra en https://evil.example.com/x y gana", 200)).toBe("Entra en evil. example. com/x y gana");
  expect(plain("Llama al +34 600 000 000 ya", 200)).toBe("Llama al ya");
  expect(plain("a\r\nBcc: x‮", 200)).toBe("a Bcc: x");
  expect(hostName("Vera\" <evil@example.com>\r\nBcc: a")).not.toMatch(/["<>@\r\n:]/);
  expect(hostName("Magic Envelope")).toBeNull();
  expect(hostName("🎉")).toBeNull();
  for (const bad of ["a@example.com,b@example.com", "a@example.com\nBcc: b@example.com", "<a@example.com>", "a b@example.com", "a@example", "a..b@example.com", "@example.com"]) expect(address(bad), bad).toBeNull();
  expect(address(" Ana+Fiesta@Example.com ")).toBe("ana+fiesta@example.com");
  expect(mailbox("a.na+x@googlemail.com")).toBe("ana@gmail.com");

  const card = party({
    heading: { text: "<img src=x onerror=1> visita evil.com" }, place: { name: "\"><a href=https://evil.com>aquí</a>", address: "www.evil.com" }, signature: { text: "Vera" },
  });
  for (const lang of LANGS) for (const kind of ["invite", "remind"] as const) {
    const link = "https://magic-envelope.com/c/abcdefghij?g=leo001", stop = "https://magic-envelope.com/stop?t=x&l=es", report = "https://magic-envelope.com/report?t=x&l=es";
    const m = guestEmail({ card: { ...card, lang } as never, guest: "<b>Leo</b> http://evil.com", host: "Vera", address: "vera@example.com", kind, link, stop, report, asks: true });
    const links = [...m.html.matchAll(/href="([^"]*)"/g)].map((x) => x[1].replaceAll("&#38;", "&"));
    expect(links).toEqual([link, stop, report]);
    expect(m.html).not.toMatch(/<img|<b>|onerror=1>|evil\.com/);
    expect(m.text.match(/https?:\/\/\S+/g)).toEqual([link, stop, report]);
    expect(m.subject).not.toMatch(/evil\.com|[\r\n]/);
    expect(m.html).toContain(`lang="${lang}"`);
  }
});
