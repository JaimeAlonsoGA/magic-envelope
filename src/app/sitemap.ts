import type { MetadataRoute } from "next";
import { LANGS, type Lang } from "@/lib/model";
import { PAGED, faqPath, galleryPath, homePath, indexPath, langsOf, occasionPath, privacyPath } from "@/lib/paths";
import { COMPLETE } from "@/lib/privacy";
import { SITE_URL } from "@/lib/site";

/**
 * Every public page in each language it exists in, each listing its translations (hreflang). Not /new: the wizard
 * renders on the client, so a crawler sees an empty page; the occasion pages are the way in.
 * No lastModified: nothing records when each page's words changed, and a made-up date teaches crawlers to ignore it.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const everyLang = (path: (l: Lang) => string, priority: number, langs: readonly Lang[] = LANGS): MetadataRoute.Sitemap =>
    langs.map((lang) => ({
      url: `${SITE_URL}${path(lang)}`,
      changeFrequency: "weekly",
      priority,
      alternates: { languages: Object.fromEntries(langs.map((l) => [l, `${SITE_URL}${path(l)}`])) },
    }));
  return [
    ...everyLang(homePath, 1),
    ...everyLang(faqPath, 0.8),
    ...everyLang(indexPath, 0.9),
    ...everyLang(galleryPath, 0.8),
    ...(COMPLETE ? everyLang(privacyPath, 0.3) : []),
    ...PAGED.flatMap((k) => everyLang((l) => occasionPath(l, k), 0.9, langsOf(k))),
    { url: `${SITE_URL}/developers`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/llms.txt`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${SITE_URL}/api/v1/openapi.json`, changeFrequency: "weekly", priority: 0.5 },
  ];
}
