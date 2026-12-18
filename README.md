# ✉ Magic Envelope

Free online invitations for events, launches, letters and parties, and 40 more occasions.
Pick a ready-made template or build one from typed blocks. Send a link: each guest opens an envelope with their name on it and replies in one tap.

Not an editor. Everything is typed and modular.

## Run

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Checks: `pnpm lint`, `pnpm typecheck`, `pnpm build`, and `pnpm e2e` for the main journey (Playwright at 320, 390, 1024, 1280, 1440 and 1920 px; the first time, `pnpm exec playwright install chromium`). `E2E_BROWSER=webkit pnpm e2e` runs them on Safari's engine. The e2e run makes its own build and blanks the Blob settings, so it only ever writes to `.data/`. `node scripts/words.mjs <url>` counts the interface words on each screen, in Spanish and English.

Locally, without any keys, published cards and uploaded images are saved under `.data/`. Only AI images need a key.

After a deploy that changes public pages, `node scripts/indexnow.mjs` tells Bing and the other IndexNow engines.
What people do (letters from the app vs. agents, guest names, RSVPs, ratings per week) comes from the store, not from analytics: `node --env-file=.env.production.local scripts/funnel.mjs` (pull the file with `vercel env pull .env.production.local --environment=production`).

A letter can have up to 100 different pictures (`lib/pictures.ts`), counted only in the fields that show one, and 250,000 characters in all (`lib/letter-size.ts`). Letters from before these limits can still be changed as long as they don't grow. Pictures can be in several letters: `pics/` in the store says which, and a picture goes with the last letter that uses it. Letters from before that was kept are written down by running `node --env-file=.env.production.local --import ./scripts/ts.mjs scripts/pictures.mjs` once after deploying; until then their pictures stay when they are deleted.

`pnpm test` checks deleting and simultaneous changes, on `.data/` and on an in-memory Vercel Blob.


## For agents

Everything the app does is available without a browser:

- **MCP** — `https://magic-envelope.com/api/mcp` (tools: `get_catalog`, `create_letter`, `get_letter`, `update_letter`)
- **REST** — `POST /api/v1/letters`, `GET|PATCH /api/v1/letters/:id` (`Authorization: Bearer <editKey>`), `GET /api/v1/catalog`
- **Specs** — `/api/v1/openapi.json`, `/api/v1/schema`, `/llms.txt`, docs at `/developers`

The REST and MCP adapters share one service layer (`src/lib/api.server.ts`) and validate with the same Zod schemas as the editor.

## Native apps (Capacitor 8)

The iOS/Android apps are thin shells around the hosted web app (it needs API routes, so no static export).
`capacitor.config.ts` points the WebView at `CAP_SERVER_URL` (default `https://magic-envelope.com`); `native-shell/` is only the offline page.

```bash
pnpm dev:lan                                   # dev server reachable from your phone
CAP_SERVER_URL=http://192.168.1.20:3000 pnpm cap:android   # or cap:ios (opens Android Studio / Xcode)
```

`src/lib/native.ts` is the single bridge: each function uses the Capacitor plugin in the app and the web API in the browser.

| Function | Native | Browser |
| --- | --- | --- |
| `share()` | system share sheet | Web Share, falls back to copying the link |
| `haptic()` | Taptic/vibration | `navigator.vibrate` |
| `copy()` | native clipboard | Clipboard API |
| `pickPhoto()` | camera / photo library | file input (`capture` opens the camera on mobile) |
| `saveFile()` | write to cache, then share (Files, Calendar…) | download |
| `onBack()` | Android back button closes sheets / wizard steps | – |
| deep links | `appUrlOpen` opens `/c/…` inside the app | – |

## Environment

| Variable | Purpose |
| --- | --- |
| `AI_GATEWAY_API_KEY` | AI image generation via Vercel AI Gateway (on Vercel, OIDC works without it) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob store for published cards (private) and images (public) |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL, e.g. `https://magic-envelope.com` (QR codes, OG images) |
| `IMAGE_MODEL` | Optional override, default `bfl/flux-2-klein-4b` (cheap and fast) |

## Architecture

```
src/lib/model.ts        Zod schemas: Card, 15 Block types, kinds, themes, languages
src/lib/blocks.ts       block registry (icons, palette, factories)
src/lib/occasions.ts    the 44 occasions: group, icon, starting blocks, styles that suit them, words people use for them
src/lib/presets.ts      what each occasion starts with, in six languages
src/lib/backdrop.ts     the background behind an invitation, worked out from its paper and envelope
src/lib/pages/          the words of each occasion's public page, per language; samples.ts has the examples
src/lib/ui.ts           app UI copy, in six languages (ui-locales.ts); ui-flow.ts holds the main journey's
src/lib/suggest.ts      what an invitation still lacks, as things to tap
src/lib/changes.ts      do guests see the latest version? (fingerprint of what was published)
src/lib/publish.ts      creates or updates the link when something needs it; there is no "publish" step
src/lib/guests.ts       reading guests as typed, pasted or picked
src/lib/styles.ts       letter styles = design-system tokens (fonts, colors, background, frame, control shape, envelope) + per-letter overrides
src/lib/i18n.ts         letter languages es · en · fr · pt · it · de (guest-facing copy + presets)
src/lib/fields.ts       field kinds (phone, email, url, date…): one validator for editor + renderer
src/lib/closure/        what closes the envelope: its shape in the card (model), each occasion's own (defaults), what it comes to (look), the drawing (relief: the same maths in raster.client and picture.server), the ticket
src/lib/craft.ts        earlier seal marks & envelope geometry/palettes (shared by app and OG image)
src/lib/color.ts        opaque shading helpers
src/lib/actions.ts      calendar (.ics / Google), maps, RSVP deep links, music embeds
src/lib/drafts.ts       drafts in localStorage (no account needed)
src/lib/store.server.ts Vercel Blob storage, or .data/ in local dev

src/components/sketch.tsx         Excalidraw-style rough.js frames and buttons
src/components/card/blocks.tsx    renderer per block type
src/components/craft.tsx          envelope art, envelope opener
src/components/closure/           the closure on the page: at rest, peeling, breaking or tearing, and stuck on the letter afterwards
src/components/editor/            the one screen: invitation and envelope, with the panel that edits or invites
src/components/invite/            the panel's invite side: shared link, guests, replies, downloads
src/components/card/rsvp.tsx      answering on the letter
src/components/wizard.tsx         starting without AI: occasion → style

/                 home: describe it (AI), ideas, start without AI, your invitations
/new              without AI (?kind=&style=&lang= decide as much as they want; kind + style open the editor)
/for, /for/[kind], /styles   the occasions and the styles, to read (other languages: /es/ocasiones, /es/invitaciones-de-…, /es/estilos)
/edit/[id]        editor (local draft; ?fix=<block> opens on a block)
/edit/[id]/preview  view as guest: the whole opening, nothing saved
/edit/[id]/invite   the same screen with the panel on Invite; opening it publishes nothing
/c/[id]/closure.webp  its sticker, drawn once and kept by the CDN
/c/[id]           public envelope (+ OG image for WhatsApp/iMessage previews)
/e/[id]#key       "edit on another device": imports the card into local drafts
/api/publish      save/overwrite a card (id + secret edit key)
/api/rsvp         a guest's answer (personal link, or a name on the shared one)
/api/upload       image upload (resized client-side)
/api/imagine      AI image → stored → URL
/api/card/[id]    card JSON for holders of the edit key

src/lib/personalize.ts            {name} token: resolution and fallbacks
src/lib/mail.ts                   envelope slots (fixed block types), stamps, per-style envelope defaults
src/components/editor/envelope-editor.tsx  envelope canvas + slot editors; closure-editor.tsx is the closure's
src/components/export-stage.tsx   flat PNG/ZIP rendering (fonts embedded per style)
```

### Adding a block type

1. Add a schema in `lib/model.ts` and include it in the `Block` union (add a migration there if you change an existing shape).
2. Add an icon, a palette entry and a factory in `lib/blocks.ts`, and its label in `lib/ui.ts`.
3. Add a renderer case and an `isEmpty` rule in `components/card/blocks.tsx`.
4. Add an editor case in `components/editor/block-editor.tsx`, using `Field` with the right field kind.
5. Add any guest-facing words to `lib/i18n.ts`.

TypeScript's exhaustive switches flag every step you missed.

## Features

- 44 occasions (`lib/occasions.ts`), led by event, launch, letter and party. 27 have a page of their own (`lib/paths.ts`, words in `lib/pages/`); the rest start in the app, because there is nothing to say about them that isn't already said.
- Home: describe the celebration and the assistant writes the invitation; ideas per occasion fill in a sentence to complete. If the assistant is off (`NEXT_PUBLIC_ASSISTANT`) or fails, the occasions are the way in.
- Without AI: occasion, then style (42: six that suit the occasion, the rest behind More). The letter's language is detected and can be changed there or under Style → More options.
- Editor: from 1024 px, the invitation and its envelope on the left and a side panel on the right for everything else (add, style, a block's settings, inviting). Narrower, the panel opens from the bottom. What is missing shows in its place on the invitation.
- App UI in six languages, following the reader; each letter has its own language
- 15 blocks: title, text, image, date, place + map, countdown, RSVP (guests answer on the letter; a WhatsApp/SMS/email contact is optional), QR, link, schedule, dress code moodboard (colors, emojis, words, pictures), gifts (IBAN copy / registry), music (Spotify/YouTube/SoundCloud), signature, divider
- AI images in 4 styles (storybook, medieval, sketch, photo) and photo upload
- 42 styles, an envelope that says who it is for: written on it while editing, replaced by the guest's name on their own link
- Invite (the same screen, another side of the panel): one link for everyone, plus guests (typed, pasted or from contacts; `{name}` in any text addresses each one)
  - every guest gets their own link (`/c/<id>?g=<guest>`); only *their* name is ever sent to their browser
  - the link is created on the first send, share or copy, never by opening the page or downloading (except an image with a QR to the letter itself). After later edits it says guests don't see them yet, with one tap to update.
  - per guest: send by their channel (WhatsApp / email / share sheet), copy the link, download the image, see sent and answered
- RSVP without a contact: the personal link says who answers, the shared one asks for a name. Guests see whether it arrived and can change it; nobody but the host sees answers. RSVP blocks stored before this (`collect` missing) stay hidden without a contact until the host updates the letter.
- Envelope (link letters): fixed slots holding real blocks — Title (recipient), Text (sender, note, on the back) and Stamp (postage, 14 perforated stamps) — edited with the same editor, placeholders and rules as the letter. Styles ship their own envelope (trim + stamp). Guests receive the front, turn it over with a tap, open it with a second; the real letter slides out.
- What closes the envelope (`closure` in the card): a ticket with the event's own title, date, time and place, which tears; or a sticker that peels: an emoji, letters, a drawing or a photo, in vinyl, holographic, metal or wax (wax breaks). Every occasion brings its own, so nobody has to choose. A sticker stays on the letter once opened, and on its image. The editor draws it on the device; a guest downloads one small picture, and the link's preview shows it large. Letters from before this keep `seal` and `sealShape`, drawn in the new wax.
- More for the envelope (`src/lib/extras`, `src/components/extras`): a zip and a ribbon that close it like the others; a lining (a pattern drawn on the device, or a photo) seen as it opens; a scratch-off foil label that takes the closure's place; confetti on opening; and a stamp drawn for the occasion or made from a photo, with a postmark of the city and date. Each occasion starts with what fits (`startsWith` in `extras/dress.ts`). With reduced motion they open at once and the confetti lies still. The zip, ribbon, foil and lining are drawn with WebGL2 on the device; the link's preview and the stamp (`/c/[id]/stamp.webp`) are drawn on the server.
- The emoji artwork is Microsoft's Fluent Emoji (MIT; notice in `public/closure/LICENSE.txt`).
- There is one invitation; an image is a download of it (PNG per guest, ZIP for all), drawn on the device, without the parts that need a screen (buttons, countdown, music). A block with `interactive: false` stays flat on the link too; the API can set it, the editor no longer shows it.
- Guests get "add to calendar", directions, a live countdown and one-tap RSVP
- Installable PWA (iOS/Android home screen), dark-mode chrome, reduced-motion support
- Published links are `noindex`; each card can be re-published from the device that created it
