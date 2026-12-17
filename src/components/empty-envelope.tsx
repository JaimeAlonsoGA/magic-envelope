"use client";

import Link from "next/link";
import { useLang, useUI } from "@/lib/locale";
import { homePath } from "@/lib/paths";

/** The 404: an unknown URL, or an invitation its sender deleted. The way out is to make one. */
export function EmptyEnvelope() {
  const t = useUI().empty;
  const lang = useLang();
  return (
    <main lang={lang} className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-6 px-6 text-center font-hand">
      <p className="text-6xl" aria-hidden>✉</p>
      <h1 className="text-4xl font-bold">{t.title}</h1>
      <p className="text-lg text-muted">{t.text}</p>
      <Link href={homePath(lang)} className="rounded-full bg-wax px-6 py-3 text-xl text-on-wax shadow-sm transition-transform hover:-translate-y-0.5">Magic Envelope</Link>
    </main>
  );
}
