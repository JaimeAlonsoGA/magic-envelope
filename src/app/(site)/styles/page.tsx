import { StylesGallery } from "@/components/styles-gallery";
import { AROUND } from "@/lib/pages/site";
import { galleryPath } from "@/lib/paths";
import { languageAlternates, pageMeta } from "@/lib/seo";

export const revalidate = 86400; // the examples' dates stay in the future
export const metadata = pageMeta("en", AROUND.en.gallery, languageAlternates(galleryPath, "en"));

export default function StylesPage() {
  return <StylesGallery lang="en" />;
}
