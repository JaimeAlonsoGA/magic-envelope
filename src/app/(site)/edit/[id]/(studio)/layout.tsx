import { Editor } from "@/components/editor/editor";

/**
 * Editing and inviting are one screen with two addresses. It lives in the layout so that going from one to
 * the other keeps everything: the scroll, what's selected and what can be undone.
 */
export default async function StudioLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <><Editor key={id} id={id} />{children}</>;
}
