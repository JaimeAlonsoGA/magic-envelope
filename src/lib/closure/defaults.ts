/**
 * What closes each occasion's envelope when nobody chooses: a ticket for what people buy or book a place for, and
 * for the rest a sticker that fits. `pick`: the emoji offered first when choosing another.
 */
import type { Kind } from "../model";
import type { Closure, Emoji, Finish } from "./model";

const ticket: Closure = { type: "ticket" };
const sticker = (emoji: Emoji, finish: Finish, color?: string): Closure => ({ type: "sticker", art: { type: "emoji", emoji }, finish, ...(color ? { color } : {}) });
const ROSE = "#c98a6b", SILVER = "#b9bcc4";

export const DEFAULT: Record<Kind, { closure: Closure; pick: Emoji[] }> = {
  event: { closure: ticket, pick: ["⭐", "🎉", "🪩", "🎤", "🔥"] },
  launch: { closure: sticker("🚀", "holo"), pick: ["🚀", "✨", "🔥", "⭐", "🏆"] },
  letter: { closure: sticker("❤️", "wax"), pick: ["❤️", "🌹", "🌸", "🕊️", "🌙"] },
  party: { closure: sticker("🪩", "holo"), pick: ["🪩", "🎉", "🥂", "🎈", "🎵"] },
  meetup: { closure: ticket, pick: ["👋", "🍕", "🚀", "🐙", "⭐"] },
  hackathon: { closure: ticket, pick: ["🐙", "🍕", "🚀", "👻", "🏆"] },
  demoday: { closure: ticket, pick: ["🚀", "🏆", "⭐", "✨", "🔥"] },
  workshop: { closure: ticket, pick: ["🎨", "📚", "🌻", "✨", "🍀"] },
  webinar: { closure: ticket, pick: ["🎤", "🚀", "⭐", "📚", "✨"] },
  conference: { closure: ticket, pick: ["🎤", "⭐", "🚀", "📚", "🏆"] },
  offsite: { closure: sticker("🏕️", "vinyl"), pick: ["🏕️", "☀️", "🌳", "🍕", "🥂"] },
  farewell: { closure: sticker("✈️", "vinyl"), pick: ["✈️", "👋", "❤️", "🍀", "🥂"] },
  retirement: { closure: sticker("🎣", "vinyl"), pick: ["🎣", "☀️", "🥂", "🏆", "🌻"] },
  opening: { closure: ticket, pick: ["✨", "🥂", "⭐", "🎈", "🍀"] },
  exhibition: { closure: ticket, pick: ["🎨", "🦋", "✨", "🌸", "⭐"] },
  concert: { closure: ticket, pick: ["🎸", "🎵", "🎤", "🔥", "🪩"] },
  booklaunch: { closure: ticket, pick: ["📚", "🌙", "✨", "🌹", "🐱"] },
  movienight: { closure: ticket, pick: ["🍿", "🌙", "⭐", "👻", "🍕"] },
  loveletter: { closure: sticker("🌹", "wax"), pick: ["🌹", "❤️", "💌", "💞", "🌙"] },
  thanks: { closure: sticker("🌸", "wax"), pick: ["🌸", "❤️", "🌻", "🫶", "🍀"] },
  apology: { closure: sticker("🕊️", "wax"), pick: ["🕊️", "❤️", "🌸", "🐶", "🌿"] },
  futureself: { closure: sticker("⏳", "metal"), pick: ["⏳", "🌙", "🚀", "✨", "🍀"] },
  santa: { closure: sticker("🎅", "vinyl"), pick: ["🎅", "🎄", "❄️", "⛄", "🎁"] },
  ask: { closure: sticker("🫶", "vinyl"), pick: ["🫶", "💍", "🌸", "💞", "👑"] },
  housewarming: { closure: sticker("🏡", "vinyl"), pick: ["🏡", "🌿", "🥂", "🍕", "🐱"] },
  dinner: { closure: sticker("🍷", "wax"), pick: ["🍷", "🌿", "🍕", "🥂", "🍓"] },
  gamenight: { closure: sticker("🎲", "vinyl"), pick: ["🎲", "🐲", "🍕", "🏆", "👻"] },
  barbecue: { closure: sticker("🍖", "vinyl"), pick: ["🍖", "🔥", "☀️", "🍹", "🌻"] },
  christmas: { closure: sticker("🎄", "wax"), pick: ["🎄", "🎁", "❄️", "⛄", "🥂"] },
  halloween: { closure: sticker("🎃", "holo"), pick: ["🎃", "👻", "🌙", "🐱", "🔥"] },
  tournament: { closure: sticker("🏆", "metal"), pick: ["🏆", "🔥", "👑", "⭐", "🍀"] },
  birthday: { closure: sticker("🎂", "vinyl"), pick: ["🎂", "🎈", "🎁", "🦄", "🎉"] },
  wedding: { closure: sticker("💍", "metal"), pick: ["💍", "❤️", "💞", "🥂", "🕊️"] },
  savethedate: { closure: sticker("💌", "vinyl"), pick: ["💌", "💍", "💞", "✨", "🥂"] },
  bachelor: { closure: sticker("🍹", "vinyl"), pick: ["🍹", "🪩", "👑", "🥂", "🔥"] },
  anniversary: { closure: sticker("💞", "metal", ROSE), pick: ["💞", "❤️", "🥂", "🌹", "💍"] },
  baby: { closure: sticker("🍼", "vinyl"), pick: ["🍼", "🎈", "🌙", "🦋", "🐶"] },
  genderreveal: { closure: sticker("🎈", "holo"), pick: ["🎈", "🍼", "🎁", "❤️", "✨"] },
  baptism: { closure: sticker("🕊️", "metal", SILVER), pick: ["🕊️", "🌿", "🌸", "✨", "🌙"] },
  communion: { closure: sticker("🌿", "metal"), pick: ["🌿", "🕊️", "✨", "🌸", "⭐"] },
  quinceanera: { closure: sticker("👑", "metal", ROSE), pick: ["👑", "🦋", "🌹", "✨", "🪩"] },
  graduation: { closure: sticker("🎓", "metal"), pick: ["🎓", "🏆", "⭐", "🥂", "🚀"] },
  reunion: { closure: sticker("🌳", "vinyl"), pick: ["🌳", "❤️", "🎈", "☀️", "🍕"] },
  petbirthday: { closure: sticker("🐾", "vinyl"), pick: ["🐾", "🐶", "🐱", "🎂", "❤️"] },
};
