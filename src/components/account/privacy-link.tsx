"use client";

import Link from "next/link";
import { useLang } from "@/lib/locale";
import { privacyPath } from "@/lib/paths";
import { ACCOUNT_TEXT } from "@/lib/ui-account";

/** Beside wherever an email is typed. In another tab: what they were doing stays as it was. */
export function PrivacyLink({ inline = false }: { /** Inside a sentence. */ inline?: boolean }) {
  const lang = useLang();
  return <Link href={privacyPath(lang)} target="_blank" className={`${inline ? "" : "inline-flex min-h-11 items-center text-base"} text-muted underline decoration-dotted underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet`}>{ACCOUNT_TEXT[lang].privacy}</Link>;
}
