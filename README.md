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

### Cleaning up

- **Sizes**: a letter can have up to 100 different pictures (`lib/pictures.ts`), counted only in the fields that show one, and 250,000 characters in all (`lib/letter-size.ts`). Letters from before these limits can still be changed as long as they don't grow.
- **Pictures** can be in several letters: `pics/` in the store says which, and a picture goes with the last letter that uses it. One replaced in a letter goes about a day later, so undoing works. One uploaded and never used goes 90 days after the last time a browser with that draft was open.
- **Deleting** writes down what there is to do (`todo/`) before starting. Whatever fails is tried again by the next requests and by `/api/cleanup`, which `schedules` in `vercel.json` calls once a day (04:20 UTC): every hour would keep the database awake. It only does what is already due, so it needs no secret.
- **The network** keeps a letter's pictures and previews for ten minutes at most (`lib/cache.ts`).
- **Once, after deploying**: `node --env-file=.env.production.local --import ./scripts/ts.mjs scripts/pictures.mjs` writes down which pictures the earlier letters use. Until then theirs stay when they are deleted.

### Firewall

The limits above are per person and per day. A rule in Vercel's Firewall stops floods earlier: path `/api/account/code` or `/api/email/code`, method POST, rate limit of 10 requests in 10 minutes per IP, answer 429. Start it in Log mode.

`pnpm test` checks deleting, simultaneous changes, accounts and replies, on `.data/` and on an in-memory Vercel Blob.


## For agents

Everything the app does is available without a browser:

- **MCP** — `https://magic-envelope.com/api/mcp` (tools: `get_catalog`, `create_letter`, `get_letter`, `update_letter`, `delete_letter`, `clear_shared_answers`, `new_edit_key`, `rate_app`). What guests typed comes marked `untrusted`, with a notice: anything new that brings guests' words to an agent has to use `fromGuest` and `GUEST_TEXT` too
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
| `BLOB_READ_WRITE_TOKEN` | Legacy: a Vercel Blob store for letters and pictures. Leave it empty everywhere: with it set the site uses Blob instead of Postgres, and the Hobby plan's 2,000 writes and listings a month run out (December 2026). Only `scripts/blob-to-db.mjs` needs it, once |
| `STORE` | Optional. Where letters, answers and pictures live (`lib/objects.server.ts`). Empty: on Vercel the Postgres of `DATABASE_URL` (table `object`), on this computer files in `.data/`. `db` uses the database here too, and on Vercel even while a Blob token is still set; `files` keeps `.data/` |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL, e.g. `https://magic-envelope.com` (QR codes, OG images) |
| `IMAGE_MODEL` | Optional override, default `bfl/flux-2-klein-4b` (cheap and fast) |
| `RESEND_API_KEY` | Sends the emails to guests. Production only, with permission to send and nothing else |
| `RESEND_WEBHOOK_SECRET` | Signature of Resend's webhook (`/api/email/events`), which reports bounces and complaints |
| `EMAIL_SECRET` | 32 random characters or more. Hashes every address we have to recognise later. **Always needed**, even if no email is ever sent: the limits on answers and reports for each connection use it too. **Never change it**: opt-outs would be forgotten |
| `EMAIL_FROM` | Optional, default `invitations@magic-envelope.com`. Its domain has to be verified in Resend |
| `EMAIL_DAILY_CAP` | Optional, default `100` (Resend's free plan). Raise it with the plan |
| `AI_TEXT_DAILY_CAP`, `AI_IMAGE_DAILY_CAP` | Optional, default `500` and `150`: letters written and pictures drawn by the AI in a day, for everyone together. `0` turns it off |
| `RENDER_DAILY_CAP`, `PREVIEW_DAILY_CAP` | Optional, default `3000` and `5000`: letters drawn as images by the server, and link previews, in a day |
| `REPORTS_TO` | Optional. Where to write when a letter, or a reply to one, is reported. Empty: nobody is told |
| `DATABASE_URL` | Postgres for accounts (see "Saving to an email") and, on Vercel, for letters and pictures too. Production and Preview must each have their own (a Neon branch for Preview), so a preview never writes where real letters are. `local` is one embedded in the process, for development and tests. Without it there are no accounts |
| `ACCOUNT_SECRET` | 32 random characters or more. Encrypts guests and emails and signs sessions. **Never change or lose it**: every account and list would be lost |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional, the two together: "Continue with Google" (see "Continue with Google"). Production only |
| `GOOGLE_TEST_URL` | An imitation of Google on this computer, for tests. Ignored on Vercel |
| `EMAIL_OUTBOX` | `on` writes emails to `.data/outbox` in a local production build, for tests. Ignored on Vercel |

## Email

Hosts can send each guest an email with their name and their own link. The three first variables are needed together; with any missing, the app says it can't send emails and opens them in the host's own mail instead. In `pnpm dev` without a key, they land in `.data/outbox` as `.json` and `.html`, codes included, and nothing leaves.

- **Who can send**: whoever holds the letter's edit key and has confirmed their own address with a six-digit code (10 minutes, 5 tries). The text is fixed; from the letter it takes the title, date and place, cleaned of links and markup.
- **Who it comes from**: always "Magic Envelope" and our address, with nothing a host wrote as the sender. The host's name and address are inside the email, and the address is the Reply-To. `hostName` (`lib/email/safe.ts`) refuses names that pass for a company, a bank or support, look-alike letters included. It makes phishing harder, not impossible.
- **Reports**: every email has a link to say it isn't from someone they know (`/report`). When three different mailboxes report a host, or mark them as spam, that host can't send any more. `scripts/reports.mjs` lists them and stops or allows a host or a letter (the commands are at its top). Every letter also has a small Report link. Anyone can use that one, so it never takes a letter down by itself: it adds it to the list, and writes to `REPORTS_TO` the first time and at the third, ten a day at most and two from one connection; the last one of the day says so. Without `REPORTS_TO`, look at the list now and then.
- **Limits a day** (`lib/email/limits.ts`, UTC), as parts of the global cap that can't take from each other: 70% for invitations (a host or an invitation, 60% of the cap and 300 at most; codes to start sending, 15% of the cap), 20% for codes to sign in, and 10% for codes asked from a browser that already did (3 for each address, and a third of them for each connection, never under 3; when it runs out, they take one of the 20%). With Google set up few people need a code, so it's 85%, 10% and 5%. A mailbox gets 4 invitations from everyone. A guest gets an invitation once and a reminder a day at most, and none after answering.
- **When the day is used up**: Invite goes on by itself to WhatsApp and to the host's own mail, the links keep working, and signing in points to Google or a passkey. Tomorrow it sends again.
- **The Resend account is shared** with another site. If Resend says its own quota is used up, it's as if our cap were, until the next day (UTC, like Resend's): nobody sees an error and we don't ask again. Its webhook tells us about everything the account sends, and what wasn't sent from the domain of `EMAIL_FROM` is ignored. Its list of suppressed addresses is for the whole account: somebody who marked the other site's email as spam can't get ours either, and only then do we find out.
- **Codes** (`lib/verify.server.ts`) only work in the browser that asked for them, so nobody can use up another person's tries. An address gets 5 a day from each connection and 10 from all; a browser where it already got in has 8 of its own. A stranger with several connections can still use up what *new* browsers get that day; passkeys, open sessions and known browsers go on working.
- **Opting out** stops invitations and reminders, never the sign-in codes that person asks for. `/stop` undoes it, also after a complaint. Resend keeps its own list of addresses that bounced or complained: those have to be removed in its dashboard too, or nothing arrives.
- **What is kept**: no address, only keyed hashes. Reports, 90 days. Per letter, who was written to and when, deleted with it; opt-outs, bounces and complaints, for good (that's what honours them); counts, 2 days; codes, about a day; a host's confirmation, 90 days. Resend keeps addresses and content 30 days.
- **Another provider**: implement `EmailProvider` in `lib/email/provider.server.ts`.

## Saving to an email

Nobody needs an account. Once an invitation is out there is one offer to save it to an email, and a small way in on the home. It takes `DATABASE_URL`, `ACCOUNT_SECRET` and a way in: Google (below), email working (above), or both; without that, the app offers nothing and works the same. To try it: `DATABASE_URL=local pnpm dev`, and read the codes in `.data/outbox`.

- **Setting it up**: create the database, add both variables, `vercel env pull .env.production.local --environment=production`, `pnpm db:migrate`, deploy. The app waits for the tables it needs, so deploying first breaks nothing. A change to the tables is a new file in `migrations/`, run before deploying it.
- **What goes where**: Postgres has accounts, sessions, passkeys, who owns each letter, and its guests (encrypted). The working copy of each letter is in Blob (`mine/<account>/…`), next to what is published.
- **Who can open a published letter**: its edit key, as always (agents, links to edit on another device), or the session of the account it is saved in. A key is checked once, when the letter is saved; the server never stores it, lists it or sends it to another device. The owner can turn the edit links off, and then only the account opens it. The API and MCP never look at cookies.
- **Sessions**: an HttpOnly, SameSite=Strict cookie, kept as a hash, new every day; if an old one comes back the session ends. 90 days unused, a year at most. Every change needs our own `Origin`. Adding a passkey and deleting everything need a code, a passkey or Google from the last 15 minutes.
- **Two devices** (`lib/account/merge.ts`): what only one changed is taken; guests are put together one by one; if both changed the invitation itself, the first to be saved keeps the link and the other stays as a copy, and both say so. Without a connection everything goes on in the browser and is saved later.
- **Deleting everything** takes the published letters down too. If storage fails halfway, it goes on by itself (see "Cleaning up"). Only the account's random id is kept, so other browsers know to clear their copies.
- **Privacy**: `/privacy` says all this to people (`lib/privacy.ts`). Keep it true. `RESPONSIBLE` and `CONTACT` say who answers for the data.

### Continue with Google

OpenID Connect on the server (`lib/account/google-id.server.ts` talks to Google and checks its answer, `google.server.ts` decides who gets in where): code flow with state, nonce and PKCE, scopes `openid email`. Nothing of Google's runs in our pages, its tokens are read once and never stored, and of the person we keep a keyed hash of Google's id. It needs `migrations/0002_google.sql`; until that has run it just isn't offered.

- **Whose account**: Google's id opens the account it is linked to and no other, whatever address it shows today. An id we don't know joins the account that holds its address only if Google runs that mailbox (gmail.com, or the organization's own domain, `hd`) and no other Google account is linked to it. With an address of another provider Google only knows that it was theirs once, so they show it's them with a code or a passkey, one time. If nobody has that address, they get an account that shows it without holding it: whoever proves the address later gets their own. So somebody can end up with two accounts if, with such an address, they first use Google and later a code.
- **Coming back**: always to `<NEXT_PUBLIC_SITE_URL>/api/account/google/back`, whatever the request says, and from there to one of the pages that can offer it. That page asks to finish, so a link to the return address does nothing by itself, and a trip only works in the browser that began it, once, for 10 minutes. What they were saving waits in the browser. Deployments at another address don't offer it.
- **Inside WhatsApp, Instagram and other apps** Google refuses to sign in, so only the code is offered (`insideApp`).
- **Setting it up** (free): in [Google Cloud](https://console.cloud.google.com/auth/overview), a project with Google Auth Platform: audience External and published, scopes `openid` and `.../auth/userinfo.email` and nothing else, and a client of type Web application whose only authorized redirect URI is the address above. The client's id and secret are the two variables. Those two scopes need no verification to work; to show our name on Google's screen, "Verify branding" asks for the home and `/privacy`, finished, and the domain verified in Search Console.

## Daily totals

`lib/budget.server.ts` counts what costs money in the shared store (`usage/<day>.json`, UTC, kept 2 days), so more connections or more servers don't buy more: AI text, AI pictures, images drawn by the server (a ZIP counts one for each guest) and link previews. One connection takes a twentieth of a total at most, and one letter 200 of the previews (a 25th of a smaller total). A ZIP for 150 guests is exactly a twentieth of the default `RENDER_DAILY_CAP`, so a lower one means smaller ZIPs. If nobody waits for a ZIP any more, the drawing stops and what wasn't drawn goes back (`vercel.json` turns that on for those two routes). When one is used up the app says so kindly and the API answers 429 `daily_limit` with `Retry-After`; a link preview shows the site's own picture instead. A letter over 20,000 characters, or very tall, isn't drawn (422 `too_long_to_draw`), and a drawing stops after 30 seconds. With the defaults, a day of abuse costs about 6 dollars, and up to about 10 more if every image is as long as they can be (prices of December 2026; check them). If the count can't be written, AI and images wait and previews go on. `scripts/reports.mjs` shows what was used today. A spending limit in Vercel and one in AI Gateway are still worth having: this doesn't count downloads or storage.

## Edit links and shared answers

- **A new edit link**: whoever holds the current one can make another (`renewKey`), and the old one stops working. Its hash is kept to tell whoever comes with it, instead of quietly making a second letter. Whoever a key leaked to can do the same, so it's a race; only saving it to an account first takes that away ("Turn off edit links"). If somebody saved the letter to an account, a new key would take nothing from them: whoever asks with a key gets 409 `account` (`saved_in_account` in the API), and nothing changes. If that wasn't the host, we have to look at it by hand.
- **Answers on the link for everyone**: one connection can leave 500 (an IPv6 /64) and one IPv6 /48, 1,000. At 5,000 in all it's full: new ones are turned away and none is ever deleted to make room. The guest is told to ask for their own link, and Invite tells the host. The connection is a keyed mark in the answer's name. The host can clear them all; answers from personal links stay.
- **Pictures of drafts**: a browser sends a random id with what it uploads, and the server keeps its hash. A picture is kept for the browser whose draft shows it (90 days, renewed weekly), and only that browser can let go of it. Besides whoever uploaded it, a browser that opened or saved its letter with the key or the account may keep it. Anybody else can show it in a letter of their own, and that keeps it only while a letter shows it.

`next.config.ts` sends the part of a content security policy that can't break a page. Limiting where scripts come from is still to do: the pages are static, so it takes hashes or `'unsafe-inline'`, and letters embed Google Maps, YouTube, Spotify and SoundCloud and draw pictures from any address.

## Answering with a letter, and who opened it

A letter without an RSVP brings a Reply button (a `reply` block: nothing to set, removable). Whoever reads it writes back on the same paper, with no account, and can be answered the same way. Parties and events keep the RSVP, with an optional note. Letters published before this don't change until their owner adds the block. Parties from when answers went out as messages have no note either: the message has room for it. It needs `ACCOUNT_SECRET`, with or without a database: without it nothing is taken and the button isn't shown.

- **Who can read**: the letter's owner (edit key, or its account) reads everything. Whoever wrote reads their own exchange, and only in the browser they wrote from: it keeps a random token, and we keep its hash. The link alone never shows that anybody replied. Clearing that browser loses the way back; there is no other.
- **A forwarded personal link**: whoever gets it can open the letter and write, and it arrives marked as through that person's link. They can't read, change or replace what the first one wrote; the owner sees two exchanges. The same goes for notes. The RSVP answer itself is one per personal link, so there the last one counts, as before.
- **Limits** (`LIMITS` in `lib/replies.server.ts`), per letter: 60 new letters a day, 40 of them through the link for everyone; 15 from one connection (an IPv6 /64) and 30 from one IPv6 /48; 5 browsers per personal link; 20 letters per exchange, in turns; 400 in all. Notes: 600, 450 of them through the link for everyone. Of the exchanges on that link, and of its notes, one connection can leave 60 and one /48, 120. What is full takes no more and nothing is deleted to make room; a note that doesn't fit never costs the answer. Connections are kept as keyed marks, also without `EMAIL_SECRET`. Each address can also try 20 an hour and 60 a day. A letter has 5000 characters at most, a note 280. Words only: no pictures, and links are plain text. The server never draws a reply: saving one as an image happens on the device.
- **The owner** can delete an exchange (for both), and stop letters and notes from one link. An exchange stops with the link it began with, whatever link it comes through. A browser that used a stopped link can't write through the one for everyone either: it says itself which links it has used, so clearing it or using another gets around that, and the way to stop such a person is to stop the link for everyone too. Either side can report: it writes to `REPORTS_TO` once for each exchange, inside the ten notices a day and two per network of reported letters, without a word of what was written. `scripts/reports.mjs` lists, reads and deletes.
- **Email**: if the letter is saved to an account that holds its address (not one that Google only showed us), one notice an hour at most per letter, without a word of what came. It uses 10% of the day at most, out of the invitations' part, and what one network sets off, a fifth of that. What arrives within that hour gets no email of its own.
- **Opened** is noted when somebody opens the envelope, never on loading the page: for a personal link, the hour of the first time; for the link for everyone, a count, once per browser. Nothing about the person. The owner doesn't count in a browser that has the letter or its session. Anyone with a link can fake an opening, so it's a hint, not proof. Emails aren't tracked.
- **Stored** in `replies/<id>.json` (words and names encrypted), `opened/<id>.json` and `reported/`; all of it goes with the letter.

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
src/lib/guests.ts       reading a pasted list: names, emails and phones; nobody twice
src/lib/ui-invite.ts    the words of Invite
src/lib/email/          emails to guests: provider, what was sent, limits, opt-outs, template and its six languages
src/lib/account/        saving to an email: database, sessions, passkeys, letters and guests, and what keeps devices the same
src/lib/ui-account.ts   its words; privacy.ts has the privacy page's
src/lib/replies.server.ts  letters that answer a letter, notes, and who opened it; ui-reply.ts has the words
src/lib/budget.server.ts  what a day may cost: one shared total for each thing that costs
src/lib/verify.server.ts  "this address is mine": codes and passes, each for one purpose

src/components/sketch.tsx         Excalidraw-style rough.js frames and buttons
src/components/actions.tsx        Buttons that go together: one height side by side, one width in a column
src/components/card/blocks.tsx    renderer per block type
src/components/craft.tsx          envelope art, envelope opener
src/components/closure/           the closure on the page: at rest, peeling, breaking or tearing, and stuck on the letter afterwards
src/components/editor/            the one screen: invitation and envelope, with the panel that edits or invites
src/components/invite/            the panel's invite side: WhatsApp, the box for guests, the next step, replies, downloads
src/components/account/           the offer after sending, getting in, and the account's one window
src/components/card/rsvp.tsx      answering on the letter
src/components/reply/             writing back: the paper, closing the envelope, reading an exchange
src/components/wizard.tsx         starting without AI: occasion → style

/                 home: describe it (AI), ideas, start without AI, your invitations
/new              without AI (?kind=&style=&lang= decide as much as they want; kind + style open the editor)
/for, /for/[kind], /styles   the occasions and the styles, to read (other languages: /es/ocasiones, /es/invitaciones-de-…, /es/estilos)
/edit/[id]        editor (local draft; ?fix=<block> opens on a block)
/edit/[id]/preview  view as guest: the whole opening, nothing saved
/edit/[id]/invite   the same screen with the panel on Invite; opening it publishes nothing
/api/account/google  to Google, /back from it, /finish when the page asks
/c/[id]/closure.webp  its sticker, drawn once and kept by the CDN
/c/[id]           public envelope (+ OG image for WhatsApp/iMessage previews)
/e/[id]#key       "edit on another device": imports the card into local drafts
/api/publish      save/overwrite a card (id + secret edit key)
/report           report a letter (?c=) or an email (?t=)
/stop             "don't email me again", from any host
/api/email        can we send? who was written to; /code, /confirm, /send, /stop, /events (Resend's webhook)
/api/rsvp         a guest's answer (personal link, or a name on the shared one)
/c/[id]/answer    what the host answered, for the browser that wrote to them
/edit/[id]/reply/[reply]   a letter somebody wrote back, opened by the host
/api/reply        a guest's letter back, and their own exchange
/api/opened       the envelope was opened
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
- 16 blocks: title, text, image, date, place + map, countdown, RSVP (guests answer on the letter; a WhatsApp/SMS/email contact is optional), reply (answer with a letter), QR, link, schedule, dress code moodboard (colors, emojis, words, pictures), gifts (IBAN copy / registry), music (Spotify/YouTube/SoundCloud), signature, divider
- AI images in 4 styles (storybook, medieval, sketch, photo) and photo upload
- 42 styles, an envelope that says who it is for: written on it while editing, replaced by the guest's name on their own link
- Invite (the same screen, another side of the panel): WhatsApp with the message written (a computer also shows a code to do it from the phone), or a list of people in one box: names, emails or phones, typed, pasted, from a spreadsheet, from contacts or from an earlier invitation (`{name}` in any text addresses each one)
  - from the list, one thing to do at a time: send the emails, then the WhatsApp chats one after another (kept after a reload), then remind whoever hasn't answered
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
