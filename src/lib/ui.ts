/**
 * App UI copy, in every language the app speaks. Components read it with useUI() (lib/locale.ts);
 * the letters themselves have their own dictionary (lib/i18n.ts). English is the source: every
 * other language is typed against it, so a missing string is a compile error.
 */
import type { BlockType, Kind, Lang } from "./model";
import { FLOW, type FlowText } from "./ui-flow";
import { de, es, fr, it, pt } from "./ui-locales";

/** English names, also used by the API and agent docs (stable, not translated). */
export const KIND_LABEL: Record<Kind, string> = {
  birthday: "Birthday", wedding: "Wedding", party: "Party", baby: "Baby shower",
  dinner: "Dinner", graduation: "Graduation", event: "Event", letter: "Letter", launch: "Launch",
  meetup: "Meetup", hackathon: "Hackathon", demoday: "Demo day", workshop: "Workshop", webinar: "Webinar", conference: "Conference", offsite: "Company offsite", farewell: "Farewell", retirement: "Retirement", opening: "Grand opening", exhibition: "Exhibition", concert: "Concert", booklaunch: "Book launch", movienight: "Movie night", loveletter: "Love letter", thanks: "Thank-you letter", apology: "Apology", futureself: "Letter to your future self", santa: "Letter to Santa", ask: "Will you be…?", housewarming: "Housewarming", gamenight: "Game night", barbecue: "Barbecue", christmas: "Christmas dinner", halloween: "Halloween", tournament: "Tournament", savethedate: "Save the date", bachelor: "Bachelor(ette) party", anniversary: "Anniversary", genderreveal: "Gender reveal", baptism: "Baptism", communion: "First Communion", quinceanera: "Quinceañera", reunion: "Reunion", petbirthday: "Pet birthday",
};

export const BLOCK_LABEL: Record<BlockType, string> = {
  heading: "Title", text: "Text", image: "Image", date: "Date", place: "Place",
  countdown: "Countdown", link: "Link", qr: "QR code", rsvp: "RSVP", reply: "Reply", agenda: "Schedule",
  dress: "Dress code", gift: "Gifts", signature: "Signature", divider: "Divider", music: "Music", stamp: "Stamp",
  video: "Video", surprise: "Surprise",
};

const en = {
  kinds: KIND_LABEL,
  more: "More",
  less: "Less",
  moreStyles: "More styles",
  blocks: BLOCK_LABEL,
  blank: "Blank",
  send: "Send",
  copy: "Copy link",
  copyShort: "Copy",
  copied: "Copied",
  edit: "Edit",
  undo: "Undo",
  theme: "Style",
  home: "Home",
  back: "Back",
  done: "Done",
  delete: "Delete",
  confirmDelete: "Tap again to delete",
  confirmUnpublish: "Tap again to delete it and its links",
  rsvp: { yes: "Coming", maybe: "Maybe", no: "Can't come", pending: "No answer yet" },
  duplicateName: "Same name, separate links.",
  duplicate: "Duplicate",
  moveUp: "Move up",
  moveDown: "Move down",
  add: "Add",
  addGroups: { suggested: "Suggested", say: "What to say", when: "When and where", guests: "Guests", more: "Pictures and more", links: "Links" },
  styleGroups: { Classic: "Classic", Elegant: "Elegant", Modern: "Modern", Playful: "Playful", Retro: "Retro" },
  editElsewhere: "Copy edit link",
  error: "Something went wrong. Try again.",
  limitReached: "Limit reached. Try again later.",
  picturesToday: "No more pictures can be drawn today. Try tomorrow, or use one of yours.",
  tooManyPictures: (n: number) => `Up to ${n} pictures. Remove some.`,
  letterTooLong: "This letter is too long. Shorten it.",
  to: "To",
  seal: "Seal",
  closure: {
    ticket: "Ticket", emoji: "Emoji", text: "Letters", drawing: "Drawing", photo: "Photo", changePhoto: "Change photo", drawHere: "Draw here", clear: "Clear drawing",
    vinyl: "Vinyl", holo: "Holo", metal: "Metal", wax: "Wax", material: "Material", color: "Colour", own: "The style's own", none: "No seal",
    zip: "Zip", ribbon: "Ribbon", satin: "Satin", velvet: "Velvet", ribbed: "Ribbed", twine: "Twine", lining: "Lining", plain: "Plain", pattern: "Pattern", opening: "Opening", confetti: "Confetti", scratch: "Scratch-off", classic: "Classic",
    draw: "Draw", postmark: "Postmark", date: "Date", keep: "Also on the letter", postmarkText: "Postmark words",
  },
  linkOnly: "link only",
  turnOver: "Flip",
  email: "Email",
  emojiSets: { wear: "Wear", colors: "Colors", nature: "Nature", mood: "Mood" },
  replay: "Replay",
  clear: "Clear",
  // style panel
  accent: "Accent",
  paper: "Paper",
  ink: "Text",
  envelope: "Envelope",
  styleDefault: "Style default",
  auto: "auto",
  fontTitles: "Titles",
  fontText: "Text",
  shape: "Shape",
  // block editors
  size: "Size",
  alignment: "Alignment",
  italic: "Italic",
  border: "Border",
  borders: { auto: "Style", none: "None", rule: "Line", ornate: "Double" },
  countdownTarget: "Countdown target",
  icon: "Icon",
  replyChannel: "Reply channel",
  dividerStyle: "Divider style",
  stamp: "Stamp",
  boardWordPh: "Linen",
  illustrationStyle: "Illustration style",
  imagine: "Generate",
  imagining: "Generating…",
  describe: "A dragon blowing out candles",
  describeLabel: "Describe the image",
  camera: "Camera",
  gallery: "Photos",
  removeImage: "Remove image",
  styles: { storybook: "Storybook", medieval: "Medieval", sketch: "Sketch", photo: "Photo" },
  shapes: { photo: "As it is", wide: "Wide", tall: "Portrait", square: "Square", round: "Round" },
  frame: "Frame", frameReset: "Reset", zoom: "Zoom",
  endBeforeStart: "Ends before it starts",
  followDate: "Event date", customDate: "Custom date", noDateBlock: "Add a Date first",
  placeName: "Name", address: "Address",
  linkUrl: "Link", linkLabel: "Button text",
  qrData: "Content", qrDataPh: "This invitation's link", qrCaption: "Caption",
  rsvpTo: { whatsapp: "WhatsApp number", sms: "Phone number", email: "Email address" },
  deadline: "Reply by",
  scheduleTime: "Time", scheduleWhat: "What happens", addItem: "Add item",
  scheduleExamples: ["Ceremony", "Dinner", "Dancing"],
  dressText: "Cocktail, all in white",
  board: { color: "Color", emoji: "Emoji", text: "Word", image: "Picture" },
  giftText: "Message", giftIban: "IBAN / Bizum / PayPal", giftUrl: "Registry link",
  musicUrl: "Spotify, YouTube or SoundCloud link", musicUnsupported: "Paste a Spotify, YouTube or SoundCloud link",
  signature: "Your name",
  headingPh: "Title", textPh: "Write something…",
  sizes: { md: "Small", lg: "Medium", xl: "Large" },
  align: { center: "Centered", left: "Left" },
  dividers: { flourish: "Flourish", stars: "Stars", line: "Line" },
  linkIcons: { link: "Link", gift: "Gift", music: "Music", video: "Video", map: "Map", camera: "Photos" },
  guestName: "Guest name",
  assistant: { note: "From the assistant" },
  tile: { published: "Link ready", edited: (when: string) => `Edited ${when}` },
  // after sending
  thanks: {
    howWasIt: "How was it?",
    stars: (n: number) => `${n} star${n === 1 ? "" : "s"}`,
    thankYou: "Thank you!",
    passItOn: "Free and without ads: pass it on.",
    close: "Close",
  },
  // public site
  site: {
    tagline: "Free online invitations",
    ratings: (n: number) => `${n} rating${n === 1 ? "" : "s"}`,
    apiDocs: "API & MCP",
    noAds: "Events, launches, letters and parties. No account",
    styles: "Styles",
    allOccasions: "All occasions",
    coffee: "Buy me a coffee",
    madeBy: "by",
    moreStyles: "More styles",
    examples: "Examples",
    occasions: "Occasions",
    faq: "Questions",
    languages: "Languages",
  },
};

export type BaseText = typeof en;
/** The main journey's copy (describe, edit, invite) lives in lib/ui-flow.ts. */
export type UIText = BaseText & FlowText;

const BASE: Record<Lang, BaseText> = { en, es, fr, pt, it, de };
export const UI_TEXT = Object.fromEntries((Object.keys(BASE) as Lang[]).map((l) => [l, { ...BASE[l], ...FLOW[l] }])) as Record<Lang, UIText>;

/** English copy, for server code that has no locale (API errors, agent docs). */
export const UI = UI_TEXT.en;
