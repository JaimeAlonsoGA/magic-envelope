/** Copy for playing only a part of a song (lib/music.ts), in the editor's language. English is the source. */
import type { Lang } from "./model";

const en = {
  part: "Only a part", from: "From", to: "To",
  bad: "Minutes:seconds, like 0:45", order: "It ends before it starts",
  other: "To play only a part, use a YouTube link.",
};
type MusicText = typeof en;

const es: MusicText = {
  part: "Solo una parte", from: "Desde", to: "Hasta",
  bad: "Minutos:segundos, como 0:45", order: "Termina antes de empezar",
  other: "Para poner solo una parte, usa un enlace de YouTube.",
};
const fr: MusicText = {
  part: "Seulement un passage", from: "De", to: "À",
  bad: "Minutes:secondes, comme 0:45", order: "La fin est avant le début",
  other: "Pour ne mettre qu’un passage, utilisez un lien YouTube.",
};
const pt: MusicText = {
  part: "Só uma parte", from: "De", to: "Até",
  bad: "Minutos:segundos, como 0:45", order: "Termina antes de começar",
  other: "Para pôr só uma parte, use um link do YouTube.",
};
const it: MusicText = {
  part: "Solo una parte", from: "Da", to: "A",
  bad: "Minuti:secondi, come 0:45", order: "Finisce prima di iniziare",
  other: "Per mettere solo una parte, usa un link YouTube.",
};
const de: MusicText = {
  part: "Nur ein Teil", from: "Von", to: "Bis",
  bad: "Minuten:Sekunden, z. B. 0:45", order: "Das Ende liegt vor dem Anfang",
  other: "Für nur einen Teil nimm einen YouTube-Link.",
};

export const MUSIC_TEXT: Record<Lang, MusicText> = { en, es, fr, pt, it, de };
