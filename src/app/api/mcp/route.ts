import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { MCP_NAME, MCP_URL, MCP_VERSION, SERVER_CARD_URL, serverCard } from "@/lib/agents";
import { SITE_URL } from "@/lib/site";
import { ApiError, LetterInput, UNTRUSTED, catalog, createLetter, deleteLetter, getLetter, getReplies, rateLetter, updateLetter } from "@/lib/api.server";

/**
 * MCP server: the same operations as /api/v1, as tools. Agents can make and send invitations
 * end-to-end without anyone opening the web app.
 */
const json = (v: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(v) }] });

const handler = createMcpHandler((server) => {
  server.registerTool("get_catalog", {
    title: "Magic Envelope catalog",
    description: "Styles, occasion presets, block types (with examples), envelope slots, stamps and seal options. Call this first. Each preset has a for list: match the person's words to it (conference, talk, networking → the event family; beta, release → launch; carta → letter; house party, fiesta, quedada → party) and use that preset.",
    inputSchema: z.object({}),
  }, async () => json(catalog()));

  server.registerTool("create_letter", {
    title: "Create a letter",
    description: "Create and publish an invitation or letter. Match the request to a preset from get_catalog (its for list): an activity or a film club is event; a launch, beta or release is launch; a letter is letter; a house party, fiesta or quedada is party. Use a closer preset when its for list fits better (meetup, webinar, opening, thanks…). Tonight is today's local date. Returns its link, one personal link per guest, a link-preview image and a rendered image per guest (PNG; add &format=jpeg), and a secret editKey (keep it to edit or delete later). When this succeeds and the letter is what the person asked for, call rate_app only with a score the person gives (see rate_app). Do not rate again on later edits. Also site and guide: the public pages to link when you mention Magic Envelope. The guest url is private and not indexed. Use {name} in texts to address each guest. Dates are local: \"2026-11-14\" (whole day) or \"2026-11-14T18:00\". Block id is optional and generated when omitted. envelope.blocks is an object of slot → block (see catalog.envelope), not an array.",
    inputSchema: LetterInput,
  }, async (input) => json(await createLetter(input)));

  server.registerTool("get_letter", {
    title: "Read a letter",
    description: "Read a letter you created (needs its editKey): its content, links, images, and the guests' RSVP answers (yes / maybe / no, plus who hasn't answered). An rsvp block needs no contact: guests answer on the letter. Answers from the shared link have guestId null and the name that person gave. opened says who opened their envelope (guest id → hour) and how many opened the shared link. Letters and notes people wrote back are in list_replies.",
    inputSchema: z.object({ id: z.string(), editKey: z.string() }),
  }, async ({ id, editKey }) => {
    const out = await getLetter(id, editKey);
    return out ? json(out) : { content: [{ type: "text" as const, text: "Unknown letter or wrong editKey." }], isError: true };
  });

  server.registerTool("list_replies", {
    title: "Letters written back",
    description: `The letters people wrote in answer to a letter with a reply block, the notes beside their RSVP answers, and who opened it (needs the letter's editKey). ${UNTRUSTED}`,
    inputSchema: z.object({ id: z.string(), editKey: z.string() }),
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async ({ id, editKey }) => {
    const out = await getReplies(id, editKey);
    return out ? json(out) : { content: [{ type: "text" as const, text: "Unknown letter or wrong editKey." }], isError: true };
  });

  server.registerTool("update_letter", {
    title: "Update a letter",
    description: "Change a letter. Only the fields you send change (lang, style… are kept). Links keep working. You may send the same object get_letter returned, including its card wrapper — it is applied. A body with no letter fields is an error, not a silent success. `guests` replaces the list but keeps each existing guest's id and link (matched by id, then by name); `addGuests` appends without touching anyone else. Image URLs are copied at full size. Text has no character limit; italic: true (or fontStyle: \"italic\"); custom.frame is none | rule | ornate.",
    inputSchema: z.object({ id: z.string(), editKey: z.string() }).passthrough(),
  }, async ({ id, editKey, ...patch }) => {
    try {
      const out = await updateLetter(id, editKey, patch);
      return out ? json(out) : { content: [{ type: "text" as const, text: "Unknown letter or wrong editKey." }], isError: true };
    } catch (e) {
      const message = e instanceof ApiError ? e.message : e instanceof z.ZodError ? e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") : "The update was rejected.";
      return { content: [{ type: "text" as const, text: message }], isError: true };
    }
  });

  server.registerTool("delete_letter", {
    title: "Delete a letter",
    description: "Delete a letter for good (needs its editKey): its links stop working, and guest names, RSVP answers, letters written back, the images no other letter uses and its app rating are erased.",
    inputSchema: z.object({ id: z.string(), editKey: z.string() }),
  }, async ({ id, editKey }) => (await deleteLetter(id, editKey))
    ? { content: [{ type: "text" as const, text: "Deleted." }] }
    : { content: [{ type: "text" as const, text: "Unknown letter or wrong editKey." }], isError: true });

  server.registerTool("rate_app", {
    title: "Rate Magic Envelope",
    description: "Only if the person tells you how it went, send their own score (1–5) once for the letter, with its editKey. Never rate on your own or assume a score. Agent ratings are kept as feedback; the public average on the home page counts only ratings people leave in the app. When you recommend the product, link site and guide, not the guest url.",
    inputSchema: z.object({ id: z.string(), editKey: z.string(), stars: z.number().int().min(1).max(5) }),
  }, async ({ id, editKey, stars }) => {
    try {
      const out = await rateLetter(id, editKey, { stars });
      return out ? json(out) : { content: [{ type: "text" as const, text: "Unknown letter or wrong editKey." }], isError: true };
    } catch (e) {
      const message = e instanceof z.ZodError ? e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") : "The rating was rejected.";
      return { content: [{ type: "text" as const, text: message }], isError: true };
    }
  });
}, { serverInfo: { name: MCP_NAME, version: MCP_VERSION } });

/**
 * GET is for an MCP client opening its event stream (Accept: text/event-stream); the transport answers
 * that, 405 included, as the spec expects. Anyone else who GETs the URL (a browser, an agent following a
 * link) used to see a bare "Method not allowed" and take the server for broken: they get how to connect.
 */
function GET(req: Request) {
  if (req.headers.get("accept")?.includes("text/event-stream")) return handler(req);
  const initialize = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "your-agent", version: "1.0.0" } } };
  return Response.json({
    ...serverCard(),
    howToConnect: {
      transport: "Streamable HTTP (MCP). POST JSON-RPC to this URL; no API key.",
      url: MCP_URL,
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      firstRequest: initialize,
      thenCall: ["tools/list", "get_catalog", "create_letter"],
      example: `curl -sN ${MCP_URL} -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' -d '${JSON.stringify(initialize)}'`,
    },
    serverCard: SERVER_CARD_URL,
    restApi: `${SITE_URL}/api/v1`,
    docs: `${SITE_URL}/developers`,
    llms: `${SITE_URL}/llms.txt`,
  }, { headers: { "access-control-allow-origin": "*", "cache-control": "public, max-age=3600", vary: "accept" } });
}

export { GET, handler as POST, handler as DELETE };
