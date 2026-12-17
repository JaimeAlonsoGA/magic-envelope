/** The words around every occasion's page, the list of occasions and the gallery of styles. */
import { KINDS, type Lang } from "../model";
import { STYLE_IDS } from "../styles";

type Around = {
  words: string; name: string; suits: string; related: string; all: string; goodFor: string; use: string;
  /** The button on a letter's page. */
  write: string;
  index: { title: string; h1: string; intro: string };
  gallery: { title: string; h1: string; intro: string };
};
const K = KINDS.length, S = STYLE_IDS.length;

export const AROUND: Record<Lang, Around> = {
  en: {
    words: "Words to copy", name: "{name} turns into each guest's name.", suits: "Styles that suit it", related: "See also", all: "All occasions", goodFor: "Good for", use: "Use this style", write: "Write it",
    index: { title: `${K} invitation ideas, by occasion`, h1: "Invitation ideas", intro: "Events, launches, letters and parties first. Then everything else worth an envelope." },
    gallery: { title: `${S} invitation styles, free`, h1: `${S} styles`, intro: "Each one is a whole invitation: paper, type, border and an envelope to match. Any of them works for any occasion." },
  },
  es: {
    words: "Textos para copiar", name: "{name} se convierte en el nombre de cada invitado.", suits: "Estilos que le van", related: "Mira también", all: "Todas las ocasiones", goodFor: "Va bien para", use: "Usar este estilo", write: "Escribirla",
    index: { title: `${K} ideas de invitación, por ocasión`, h1: "Ideas de invitación", intro: "Primero eventos, lanzamientos, cartas y fiestas. Después, todo lo demás que merece un sobre." },
    gallery: { title: `${S} estilos de invitación gratis`, h1: `${S} estilos`, intro: "Cada uno es una invitación entera: papel, letra, borde y un sobre a juego. Todos sirven para cualquier ocasión." },
  },
  fr: {
    words: "Textes à copier", name: "{name} devient le nom de chaque invité.", suits: "Les styles qui lui vont", related: "À voir aussi", all: "Toutes les occasions", goodFor: "Idéal pour", use: "Utiliser ce style", write: "L’écrire",
    index: { title: `${K} idées d’invitation, par occasion`, h1: "Idées d’invitation", intro: "D’abord les événements, les lancements, les lettres et les fêtes. Puis tout ce qui mérite une enveloppe." },
    gallery: { title: `${S} styles d’invitation gratuits`, h1: `${S} styles`, intro: "Chacun est une invitation complète : papier, caractères, bordure et enveloppe assortie. Tous conviennent à toutes les occasions." },
  },
  pt: {
    words: "Textos para copiar", name: "{name} vira o nome de cada convidado.", suits: "Estilos que combinam", related: "Veja também", all: "Todas as ocasiões", goodFor: "Bom para", use: "Usar este estilo", write: "Escrever",
    index: { title: `${K} ideias de convite, por ocasião`, h1: "Ideias de convite", intro: "Primeiro eventos, lançamentos, cartas e festas. Depois, tudo o mais que merece um envelope." },
    gallery: { title: `${S} estilos de convite grátis`, h1: `${S} estilos`, intro: "Cada um é um convite inteiro: papel, letra, borda e um envelope combinando. Qualquer um serve para qualquer ocasião." },
  },
  it: {
    words: "Testi da copiare", name: "{name} diventa il nome di ogni ospite.", suits: "Gli stili giusti", related: "Guarda anche", all: "Tutte le occasioni", goodFor: "Adatto a", use: "Usa questo stile", write: "Scrivila",
    index: { title: `${K} idee per un invito, per occasione`, h1: "Idee per un invito", intro: "Prima eventi, lanci, lettere e feste. Poi tutto il resto che merita una busta." },
    gallery: { title: `${S} stili di invito gratis`, h1: `${S} stili`, intro: "Ognuno è un invito intero: carta, caratteri, bordo e una busta abbinata. Vanno bene tutti per qualsiasi occasione." },
  },
  de: {
    words: "Texte zum Kopieren", name: "Aus {name} wird der Name des Gastes.", suits: "Passende Stile", related: "Auch interessant", all: "Alle Anlässe", goodFor: "Passt zu", use: "Diesen Stil verwenden", write: "Jetzt schreiben",
    index: { title: `${K} Ideen für Einladungen, nach Anlass`, h1: "Ideen für Einladungen", intro: "Zuerst Events, Launches, Briefe und Partys. Dann alles andere, was einen Umschlag verdient." },
    gallery: { title: `${S} kostenlose Einladungsstile`, h1: `${S} Stile`, intro: "Jeder ist eine ganze Einladung: Papier, Schrift, Rahmen und ein passender Umschlag. Alle passen zu jedem Anlass." },
  },
};
