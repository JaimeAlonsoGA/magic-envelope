/** A saved letter as it travels between the browser and the server. Both check it with this. */
import { z } from "zod";
import { Card } from "../model";

const gid = z.string().regex(/^[\w-]{4,16}$/);
const at = z.number().finite();
/** Guests as they were typed, unfinished ones included: what matters is not losing them. */
const Person = z.object({ id: gid, name: z.string().max(200), phone: z.string().max(200).optional(), email: z.string().max(320).optional() });

/** Goes to Blob, with the rest of the letters. */
export const Doc = z.object({
  card: Card, updatedAt: at, publishedAt: at.optional(), publishedCard: z.string().max(40).optional(), rsvpNew: z.boolean().optional(), copy: z.boolean().optional(),
});
/** Goes encrypted to the database. */
export const People = z.object({
  guests: z.array(Person).max(1000).optional(),
  sent: z.record(gid, at).optional(),
  how: z.record(gid, z.enum(["chat", "mail", "link", "share", "email"])).optional(),
  reminded: z.record(gid, at).optional(),
  mail: z.record(gid, z.object({ to: z.string().max(320), at, state: z.enum(["sent", "unreachable"]) })).optional(),
  publishedGuests: z.record(gid, z.string().max(200)).optional(),
});
export const Content = Doc.extend(People.shape).extend({ publishedId: z.string().regex(/^[\w-]{6,32}$/).optional() });
export type Content = z.infer<typeof Content>;

export const LETTER_ID = /^[\w-]{6,32}$/;
export type Saved = Content & { id: string; v: number; /** Edit links are off. */ locked: boolean };

/** What `PUT /api/account/letters/:id` answers when it can't save. */
export type SaveError =
  | "changed" // another device saved first: `letter` is what's there now
  | "gone" // deleted from another device
  | "dead" // its link no longer exists, or never opened with that key
  | "other" // its link is in another account
  | "full" | "bad" | "failed";
