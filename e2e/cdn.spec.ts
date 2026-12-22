import { expect, party, test } from "./helpers";

/** Only Vercel's network may keep the wizard's first screen; a browser keeps nothing, and a letter stays uncached. */
test("the wizard's first screen may be kept by Vercel's network, nothing else is", async ({ request }, info) => {
  test.skip(info.project.name !== "1280", "server headers, not a screen size");
  for (const url of ["/new", "/new?kind=party&lang=es"]) {
    const res = await request.get(url);
    expect(res.status()).toBe(200);
    expect(res.headers()["vercel-cdn-cache-control"]).toBe("max-age=86400");
    expect(res.headers()["cache-control"]).toMatch(/no-store/);
    expect(res.headers()["set-cookie"]).toBeUndefined();
  }
  const rsc = await request.get("/new", { headers: { rsc: "1" } });
  expect(rsc.headers()["vercel-cdn-cache-control"]).toBe("max-age=86400");

  const { id } = await (await request.post("/api/publish", { data: { card: party() }, headers: { "x-forwarded-for": "10.88.0.1" } })).json();
  for (const url of [`/c/${id}`, "/edit/x", "/e/x", "/"]) expect((await request.get(url, { maxRedirects: 0 })).headers()["vercel-cdn-cache-control"], url).toBeUndefined();
});
