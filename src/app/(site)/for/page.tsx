import { OccasionsIndex } from "@/components/occasions-index";
import { AROUND } from "@/lib/pages/site";
import { indexPath } from "@/lib/paths";
import { languageAlternates, pageMeta } from "@/lib/seo";

export const revalidate = 86400; // the examples' dates stay in the future
export const metadata = pageMeta("en", AROUND.en.index, languageAlternates(indexPath, "en"));

export default function OccasionsPage() {
  return <OccasionsIndex lang="en" />;
}
