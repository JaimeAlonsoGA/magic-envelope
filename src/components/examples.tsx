import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CardPreview } from "@/components/card/card-preview";
import type { Card } from "@/lib/model";

/**
 * Example invitations, as real text at a size that can be read: swiped through on a phone, side by side on a
 * wide screen, all cut at the same height. Each one is a link (the caption's, stretched over it).
 */
export function Examples({ label, items }: { label: string; items: { card: Card; href: string; name: string }[] }) {
  return (
    <section aria-label={label} className={`-mx-5 flex snap-x snap-mandatory items-start gap-4 [--h:25rem] [--z:.64] overflow-x-auto px-5 pb-3 pt-1 sm:mx-0 sm:grid sm:gap-6 sm:overflow-visible sm:px-0 ${items.length === 4 ? "sm:grid-cols-2 lg:grid-cols-4 lg:[--h:22rem] lg:[--z:.54]" : "sm:grid-cols-3 xl:gap-8"}`}>
      {items.map(({ card, href, name }) => (
        <article key={href} className="group relative w-[84%] shrink-0 snap-center sm:w-auto">
          <CardPreview card={card} className="transition-transform duration-200 group-hover:-translate-y-1" />
          <Link href={href} className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-md font-hand text-lg text-muted transition-colors after:absolute after:inset-0 hover:text-wax focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet">
            {name} <ArrowRight size={16} aria-hidden />
          </Link>
        </article>
      ))}
    </section>
  );
}
