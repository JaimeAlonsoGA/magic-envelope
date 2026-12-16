import type { Metadata } from "next";
import { Editor } from "@/components/editor/editor";

export const metadata: Metadata = { title: "Edit invitation", robots: { index: false, follow: false } };

export default async function EditPage({ params, searchParams }: PageProps<"/edit/[id]">) {
  const { id } = await params;
  const { fix } = await searchParams;
  return <Editor key={id} id={id} fix={typeof fix === "string" ? fix : undefined} />;
}
