import type { Metadata } from "next";
import { Invite } from "@/components/invite/invite";

export const metadata: Metadata = { title: "Invite", robots: { index: false, follow: false } };

export default async function InvitePage({ params }: PageProps<"/edit/[id]/invite">) {
  const { id } = await params;
  return <Invite key={id} id={id} />;
}
