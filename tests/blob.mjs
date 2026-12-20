// Vercel Blob in memory: what the store uses of it, with etags, conditional writes and a little random
// delay, so requests really cross. Reads give a weak etag, as a compressed answer does. Answers as the real one does when a condition isn't met.
import { randomUUID } from "node:crypto";

export class BlobPreconditionFailedError extends Error {}
export const blobs = new Map();
/** Set it to make the store fail for some names. */
export const broken = { on: null };
const check = (names) => { if (broken.on && [names].flat().some((n) => broken.on(n))) throw new Error("store down"); };
const wait = () => new Promise((ok) => setTimeout(ok, Math.random() * 6));
const bytes = async (b) => new Uint8Array(await new Response(b).arrayBuffer());

export async function get(name) {
  await wait();
  const b = blobs.get(name);
  return b ? { statusCode: 200, stream: new Response(b.body).body, blob: { etag: `W/${b.etag}`, pathname: name } } : null;
}
export async function put(name, body, { ifMatch, allowOverwrite } = {}) {
  check(name);
  const data = await bytes(body);
  await wait();
  const now = blobs.get(name);
  if (ifMatch && now?.etag !== ifMatch) throw new BlobPreconditionFailedError("precondition");
  if (now && !allowOverwrite) throw new Error("This blob already exists");
  blobs.set(name, { body: data, etag: randomUUID(), at: new Date() });
  return { pathname: name };
}
export async function del(names, { ifMatch } = {}) {
  check(names);
  await wait();
  if (ifMatch && blobs.get(names)?.etag !== ifMatch) throw new BlobPreconditionFailedError("precondition");
  for (const n of [names].flat()) blobs.delete(n);
}
export async function list({ prefix }) {
  await wait();
  return { hasMore: false, blobs: [...blobs].filter(([n]) => n.startsWith(prefix ?? "")).map(([pathname, b]) => ({ pathname, uploadedAt: b.at })) };
}
