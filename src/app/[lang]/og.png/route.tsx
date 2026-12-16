import { siteImage } from "@/lib/og.server";
import { LANGS, type Lang } from "@/lib/model";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => LANGS.filter((l) => l !== "en").map((lang) => ({ lang }));

export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) {
  return siteImage((await params).lang as Lang);
}
