import { PrivacyPage } from "@/components/privacy-page";
import { privacyMeta } from "@/lib/seo";

export const metadata = privacyMeta("en");

export default function Page() {
  return <PrivacyPage lang="en" />;
}
