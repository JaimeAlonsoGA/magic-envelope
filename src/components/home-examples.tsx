import { Examples } from "@/components/examples";
import { Questions } from "@/components/questions";
import { brief } from "@/lib/faq";
import type { Lang } from "@/lib/model";
import { occasionPath, type PagedKind } from "@/lib/paths";
import { sampleCard } from "@/lib/samples";
import { UI_TEXT } from "@/lib/ui";

/** One example of each lead, in four different styles. */
const SHOWN: [PagedKind, 0 | 1 | 2][] = [["event", 2], ["launch", 0], ["letter", 0], ["party", 0]];

export function LeadExamples({ lang }: { lang: Lang }) {
  const ui = UI_TEXT[lang];
  return <Examples label={ui.site.examples} items={SHOWN.map(([kind, i]) => ({ card: sampleCard(kind, lang, i), href: occasionPath(lang, kind), name: ui.kinds[kind] }))} />;
}

/** Below the one thing to do on the home page: what people make here, and what they ask. */
export function HomeExamples({ lang }: { lang: Lang }) {
  return (
    <>
      <div className="mt-14 w-full">
        <LeadExamples lang={lang} />
      </div>
      <Questions className="mt-14 w-full max-w-2xl" items={brief(lang)} />
    </>
  );
}
