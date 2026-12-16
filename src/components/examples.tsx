import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CardView } from "@/components/card/card-view";
import type { Card } from "@/lib/model";
import { SITE_URL } from "@/lib/site";

/**
 * Example invitations, as real text at a size that can be read: swiped through on a phone, side by side on a
 * wide screen. Each one is a link (the caption's, stretched over it).
 */
export function Examples({ label, items }: { label: string; items: { card: Card; href: string; name: string }[] }) {
  return (
    <section aria-label={label} className="-mx-5 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-5 pb-3 pt-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 xl:gap-8">
      {items.map(({ card, href, name }) => (
        <article key={href} className="group relative w-[84%] shrink-0 snap-center sm:w-auto">
          <div className="transition-transform duration-200 [zoom:0.72] group-hover:-translate-y-1"><CardView card={card} shareUrl={SITE_URL} /></div>
          <Link href={href} className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-md font-hand text-lg text-muted transition-colors after:absolute after:inset-0 hover:text-wax focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet">
            {name} <ArrowRight size={16} aria-hidden />
          </Link>
        </article>
      ))}
    </section>
  );
}
