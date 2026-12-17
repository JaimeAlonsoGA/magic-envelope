// node tests/google-server.mjs 4332: the imitation of Google, for a site at NEXT_PUBLIC_SITE_URL that has GOOGLE_TEST_URL
// pointing here and the two settings of google.mjs.
import { imitateGoogle } from "./google.mjs";

const g = await imitateGoogle({ port: Number(process.argv[2]), back: `${process.env.NEXT_PUBLIC_SITE_URL}/api/account/google/back` });
console.log(`an imitation of Google at ${g.url}`);
