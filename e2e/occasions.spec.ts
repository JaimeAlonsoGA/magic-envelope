import { drafts, expect, noSideScroll, test } from "./helpers";

const LEADS = ["Evento", "Lanzamiento", "Carta", "Fiesta"];

test("the four leads come first, and the rest waits behind More, findable by any of its names", async ({ page }) => {
  for (const [path, role] of [["/es", "button"], ["/new?lang=es", "link"]] as const) {
    await page.goto(path);
    const scope = page.locator("main");
    await expect(scope.getByRole(role, { name: "Evento", exact: true })).toBeVisible();
    const first = await scope.locator("li").filter({ visible: true }).allTextContents();
    expect(first.slice(0, 4).map((t) => t.replace(/^[^\p{L}]+/u, "").trim())).toEqual(LEADS);
    await expect(scope.getByRole(role, { name: "Barbacoa" })).toBeHidden();
    await scope.getByRole("button", { name: "Más", exact: true }).click();
    for (const g of ["Trabajo y tecnología", "Cultura", "Cartas", "En casa", "Familia"]) await expect(scope.getByRole("heading", { name: g, level: 2, exact: true })).toBeVisible();
    await noSideScroll(page);
    const find = scope.getByPlaceholder("Buscar");
    await find.fill("BBQ");
    await expect(scope.getByRole(role, { name: "Barbacoa" })).toBeVisible();
    await expect(scope.getByRole(role, { name: "Hackatón" })).toHaveCount(0);
    await find.fill("mariage"); // another language's word finds it too
    await expect(scope.getByRole(role, { name: "Boda" }).last()).toBeVisible();
    await find.fill("zzzz");
    await expect(scope.getByText("No hay nada con ese nombre.")).toBeVisible();
  }
});

test("each occasion starts with what it needs, and a letter never starts with an event", async ({ page }) => {
  const start = async (kind: string) => {
    await page.goto(`/new?kind=${kind}&lang=es`);
    await page.getByRole("button", { name: "Crear invitación" }).click();
    await page.waitForURL(/\/edit\//);
    const d = (await drafts(page)).sort((a, b) => Number(b.updatedAt) - Number(a.updatedAt))[0];
    return { types: d.card.blocks.map((b) => b.type), card: d.card as unknown as { style: string; closure: object; kind: string } };
  };
  for (const kind of ["loveletter", "thanks", "apology", "santa", "ask"]) {
    const { types } = await start(kind);
    for (const t of ["date", "place", "rsvp", "agenda", "countdown"]) expect(types, kind).not.toContain(t);
  }
  const future = await start("futureself");
  expect(future.types).toContain("date");
  expect(future.types).not.toContain("rsvp");
  const hack = await start("hackathon");
  expect(hack.card).toMatchObject({ kind: "hackathon", style: "terminal", closure: { type: "ticket" } });
  expect(hack.types).toEqual(expect.arrayContaining(["date", "place", "agenda", "link", "rsvp"]));
  const web = await start("webinar");
  expect(web.types).toContain("link");
  expect(web.types).not.toContain("place");
});

test("an occasion behind More fills in its own sentence", async ({ page }) => {
  await page.goto("/es");
  await page.getByRole("button", { name: "Más", exact: true }).first().click();
  await page.getByRole("button", { name: "Carta de amor" }).click();
  await expect(page.getByLabel("¿Qué quieres celebrar?")).toHaveValue("Carta de amor para [nombre], para decirle [lo que quieras decir].");
});

test("the styles that suit come first; the other ones load no font until they are asked for", async ({ page }) => {
  const fonts = new Set<string>();
  page.on("request", (r) => { if (r.resourceType() === "font") fonts.add(r.url()); });
  await page.goto("/new?kind=loveletter&lang=es");
  const group = page.getByRole("group", { name: "Estilo" });
  await expect(group.locator("[aria-pressed]").filter({ visible: true })).toHaveCount(6);
  await expect(group.locator("[aria-pressed=true]")).toHaveAccessibleName("Correo aéreo");
  await page.waitForLoadState("networkidle");
  const before = fonts.size;
  expect(before).toBeLessThan(12);
  await group.getByRole("button", { name: "Más estilos" }).click();
  await expect(group.locator("[aria-pressed]").filter({ visible: true })).toHaveCount(42);
  await expect.poll(() => fonts.size).toBeGreaterThan(before + 10);
  await group.getByRole("button", { name: "Terminal" }).click();
  await group.getByRole("button", { name: "Menos" }).click();
  await expect(group.locator("[aria-pressed]").filter({ visible: true })).toHaveCount(6);
  await noSideScroll(page);
});

test("every preset and style in the catalog makes a letter", async ({ request }) => {
  const c = await (await request.get("/api/v1/catalog")).json();
  expect(c.presets.slice(0, 4).map((p: { id: string }) => p.id)).toEqual(["event", "launch", "letter", "party"]);
  for (const id of ["letter", "birthday", "party", "launch", "dinner", "event", "wedding", "graduation", "baby"]) expect(c.presets.map((p: { id: string }) => p.id)).toContain(id);
  expect(c.presets).toHaveLength(44);
  expect(c.styles).toHaveLength(42);
  for (const [i, p] of c.presets.entries()) {
    const r = await request.post("/api/v1/letters", { data: { lang: "de", preset: p.id, style: c.styles[i % c.styles.length].id }, headers: { "x-forwarded-for": `10.9.8.${i}` } });
    expect(r.status(), p.id).toBe(201);
  }
});
