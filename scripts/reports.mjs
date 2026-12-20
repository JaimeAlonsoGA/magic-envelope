// What people reported, and stopping a host or a letter. Hosts are shown by a hash: we don't have their address.
//
//   vercel env pull .env.production.local --environment=production
//   node --env-file=.env.production.local --import ./scripts/ts.mjs scripts/reports.mjs [command]
//
//   (nothing)                        list the letters and hosts reported, who is stopped, and what the AI and images used today
//   stop-host <hash or address>      no more emails from them        allow-host <hash or address>   undo it
//   read-reply <letter> <reply>      what was written, to judge a report (needs ACCOUNT_SECRET)
//   delete-reply <letter> <reply>    that exchange goes, for both
//   seen <id or link>                a reported letter is fine: it leaves the list
//   stop-letter <id or link>         nobody but its owner can see it  allow-letter <id or link>     undo it
if (!process.env.BLOB_READ_WRITE_TOKEN && !/^(postgres(ql)?:|local$)/.test(process.env.DATABASE_URL ?? "") && !process.argv.includes("--local")) {
  console.error("DATABASE_URL is missing: run with --env-file (see the top of this file), or --local for .data/.");
  process.exit(1);
}
process.env.STORE ||= process.argv.includes("--local") ? "files" : "db"; // the store of the site: Postgres, or Vercel Blob while it has a token
const [what, who = "", reply = ""] = process.argv.slice(2).filter((a) => a !== "--local");
const { blockHost, clearLetterReport, listLetterReports, listReports } = await import("../src/lib/email/reports.server.ts");
const { personOf } = await import("../src/lib/email/secret.server.ts");
const { blockCard } = await import("../src/lib/store.server.ts");
const { usedToday } = await import("../src/lib/budget.server.ts");
const { dropReply, replyWords, reportedReplies } = await import("../src/lib/replies.server.ts");
const host = () => {
  if (who.includes("@") && !process.env.EMAIL_SECRET && !process.argv.includes("--local")) throw new Error("EMAIL_SECRET is missing: an address can't be recognised without it.");
  const h = who.includes("@") ? personOf(who.trim().toLowerCase()) : who;
  if (!/^[\w-]{43}$/.test(h)) throw new Error("Not a host: an address, or the hash in the list.");
  return h;
};
const letter = () => who.match(/(?:\/c\/|^)([\w-]{6,32})(?:[?#/]|$)/)?.[1] ?? "";
if (what === "stop-host" || what === "allow-host") { await blockHost(host(), what === "stop-host"); console.log("Done."); }
else if (what === "stop-letter" || what === "allow-letter") console.log((await blockCard(letter(), what === "stop-letter")) ? "Done. Copies of it in the network last ten minutes." : "There is no such letter.");
else if (what === "read-reply") console.log(JSON.stringify((await replyWords(letter())).find((r) => r.id === reply) ?? "There is no such reply.", null, 2));
else if (what === "delete-reply") console.log((await dropReply(letter(), reply)) ? "Done." : "There is no such reply.");
else if (what === "seen") console.log((await clearLetterReport(letter())) ? "Done." : "Nobody reported that letter.");
else console.log(JSON.stringify({ letters: await listLetterReports(), replies: await reportedReplies(), hosts: await listReports(), usedToday: await usedToday() }, null, 2));
