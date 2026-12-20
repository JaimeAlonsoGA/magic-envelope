/**
 * Bold in a text block: `**words**`. It is the only markup there is, so nothing else anybody types ever changes
 * meaning. A pair that doesn't close, or that holds only spaces, is left as the asterisks it is.
 */
const BOLD = /\*\*(?=\S)([\s\S]*?\S)\*\*/g;

export type Run = { text: string; bold: boolean };

/** The text in runs, bold or not, in order. */
export function runs(text: string): Run[] {
  const out: Run[] = [];
  let last = 0;
  for (const m of text.matchAll(BOLD)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), bold: false });
    out.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < text.length || !out.length) out.push({ text: text.slice(last), bold: false });
  return out;
}

/** The words without the markers: for anywhere that shows plain text. */
export const plain = (text: string) => text.replace(BOLD, "$1");

/**
 * The editor's B button: the selection becomes bold, or stops being bold if it already was. With nothing selected it
 * opens an empty pair at the cursor. Returns the new text and where the selection goes.
 */
export function toggleBold(text: string, start: number, end: number): { text: string; start: number; end: number } {
  // spaces at the edges of a selection stay outside the markers
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  const before = text.slice(0, start), inside = text.slice(start, end), after = text.slice(end);
  if (before.endsWith("**") && after.startsWith("**"))
    return { text: before.slice(0, -2) + inside + after.slice(2), start: start - 2, end: end - 2 };
  if (inside.length > 4 && inside.startsWith("**") && inside.endsWith("**"))
    return { text: before + inside.slice(2, -2) + after, start, end: end - 4 };
  return { text: `${before}**${inside}**${after}`, start: start + 2, end: end + 2 };
}
