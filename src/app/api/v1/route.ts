import { SITE_URL } from "@/lib/site";

/** API index: where everything is. */
export function GET() {
  return Response.json({
    name: "Magic Envelope API",
    version: "v1",
    description: "Create and send beautiful invitations and letters — each guest gets their own addressed link. Free, no account.",
    docs: `${SITE_URL}/developers`,
    openapi: `${SITE_URL}/api/v1/openapi.json`,
    mcp: `${SITE_URL}/api/mcp`,
    llms: `${SITE_URL}/llms.txt`,
    endpoints: {
      catalog: "GET /api/v1/catalog",
      schema: "GET /api/v1/schema",
      create: "POST /api/v1/letters",
      read: "GET /api/v1/letters/{id} (Authorization: Bearer <editKey>)",
      replies: "GET /api/v1/letters/{id}/replies[?new=1&since=<ISO date-time>] (Authorization: Bearer <editKey>)",
      answerReply: "POST /api/v1/letters/{id}/replies/{exchangeId} { text, name, email?, phone? } (Authorization: Bearer <editKey>): returns notified and a wa.me link",
      update: "PATCH /api/v1/letters/{id} (Authorization: Bearer <editKey>)",
      newEditKey: "POST /api/v1/letters/{id}/key (Authorization: Bearer <editKey>): a new editKey, the old one stops working",
      clearSharedAnswers: "DELETE /api/v1/letters/{id}/rsvps (Authorization: Bearer <editKey>)",
      rate: "POST /api/v1/letters/{id}/rating { stars } (Authorization: Bearer <editKey>)",
      upload: "POST /api/upload, multipart field file: a picture or a video up to 4 MB; use the returned src",
    },
  }, { headers: { "access-control-allow-origin": "*" } });
}
