import { ChevronDown } from "lucide-react";
import Link from "next/link";
import type { Faq } from "@/lib/faq";

/** "/developers" in an answer is a link; everything else is plain text. */
const Answer = ({ text }: { text: string }) => {
  const [before, after] = text.split("/developers");
  return after === undefined ? <>{text}</> : <>{before}<Link href="/developers" className="text-violet underline underline-offset-4">/developers</Link>{after}</>;
};

/** Questions to open one at a time. The answers are in the page all along, for whoever searches in it. */
export function Questions({ items, className = "" }: { items: Faq[]; className?: string }) {
  return (
    <div className={`divide-y divide-dashed divide-ink/15 border-y border-dashed border-ink/15 ${className}`}>
      {items.map((item) => (
        <details key={item.q} className="group">
          <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-md py-2 font-hand text-xl leading-snug marker:content-none hover:text-wax focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet [&::-webkit-details-marker]:hidden">
            <h2>{item.q}</h2> <ChevronDown size={20} aria-hidden className="shrink-0 text-muted transition-transform group-open:rotate-180" />
          </summary>
          <p className="pb-5 pr-8 text-lg leading-relaxed"><Answer text={item.a} /></p>
        </details>
      ))}
    </div>
  );
}
