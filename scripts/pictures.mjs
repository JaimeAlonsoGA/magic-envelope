// Run once after the deployment that keeps track of which letters use each picture (pics/ in the store).
// Letters from before it get written down, so deleting them takes their pictures too, unless another letter
// uses them. Until then those pictures are kept. Safe to run again. Prints counts only.
//
//   vercel env pull .env.production.local --environment=production
//   node --env-file=.env.production.local --import ./scripts/ts.mjs scripts/pictures.mjs
if (!process.env.BLOB_READ_WRITE_TOKEN && !/^(postgres(ql)?:|local$)/.test(process.env.DATABASE_URL ?? "") && !process.argv.includes("--local")) {
  console.error("DATABASE_URL is missing: run with --env-file (see the top of this file), or --local for .data/.");
  process.exit(1);
}
process.env.STORE ||= process.argv.includes("--local") ? "files" : "db"; // the store of the site: Postgres, or Vercel Blob while it has a token
const { settlePictures } = await import("../src/lib/store.server.ts");
console.log(await settlePictures());
