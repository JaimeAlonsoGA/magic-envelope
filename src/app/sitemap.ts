import type { MetadataRoute } from "next";
import { LANGS, type Lang } from "@/lib/model";
import { PAGED, faqPath, homePath, occasionPath } from "@/lib/paths";
import { SITE_URL } from "@/lib/site";

/**
 * Every public page in every language, each listing its translations (hreflang). Not /new: the wizard
 * renders on the client, so a crawler sees an empty page; the occasion pages are the way in.
 * No lastModified: nothing records when each page's words changed, and a made-up date teaches crawlers to ignore it.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const everyLang = (path: (l: Lang) => string, priority: number): MetadataRoute.Sitemap =>
    LANGS.map((lang) => ({
      url: `${SITE_URL}${path(lang)}`,
      changeFrequency: "weekly",
      priority,
      alternates: { languages: Object.fromEntries(LANGS.map((l) => [l, `${SITE_URL}${path(l)}`])) },
    }));
  return [
    ...everyLang(homePath, 1),
    ...everyLang(faqPath, 0.8),
    ...PAGED.flatMap((k) => everyLang((l) => occasionPath(l, k), 0.9)),
    { url: `${SITE_URL}/developers`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/llms.txt`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${SITE_URL}/api/v1/openapi.json`, changeFrequency: "weekly", priority: 0.5 },
  ];
}
