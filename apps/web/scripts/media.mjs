// Works out which files in public/ the site actually references.
//
//   node scripts/media.mjs          check: fail if something references a missing file
//   node scripts/media.mjs --prune  check, then delete every unreferenced file from public/
//
// A file counts as referenced if either
//   1. a string literal in app/ (ts/tsx/css) is exactly its URL path, e.g.
//      src="/events/foo/videos/a.mp4", or
//   2. a string in the data exported by app/lib/{events,gear}.ts
//      is its URL path (they build paths via helpers/templates, so they're imported, not grepped).
//
// Files directly in public/ (placeholder.svg, favicon, robots.txt...) always stay.
// --prune is meant for the Dockerfile's builder stage; it never touches git.
import { readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(root, "public");
const prune = process.argv.includes("--prune");

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );

// URL path ("/events/x/a.jpg") -> true, for every file in public/.
const onDisk = new Set(walk(publicDir).map((f) => "/" + relative(publicDir, f).split(sep).join("/")));
const isMediaFolder = (p) => /^\/(events|gear)\//.test(p);

const referenced = new Map(); // url path -> where it was found
const note = (p, where) => referenced.has(p) || referenced.set(p, where);

// 1. string literals in source
const literal = /["'`](\/[^"'`\s${}]+\.[A-Za-z0-9]+)["'`]/g;
for (const file of walk(join(root, "app")).filter((f) => /\.(tsx?|css)$/.test(f))) {
  // Full-line // comments are skipped, so example paths in template comments don't count.
  const code = readFileSync(file, "utf8").replace(/^\s*\/\/.*$/gm, "");
  for (const [, p] of code.matchAll(literal)) {
    // Only count paths that exist, or look like our media — "/api/x.json" etc. aren't ours.
    if (onDisk.has(p) || isMediaFolder(p)) note(p, relative(root, file));
  }
}

// 2. everything the data modules export
for (const mod of ["events", "gear"]) {
  const data = await import(pathToFileURL(join(root, `app/lib/${mod}.ts`)).href);
  const collect = (v) => {
    if (typeof v === "string") v.startsWith("/") && note(v, `app/lib/${mod}.ts`);
    else if (v && typeof v === "object") Object.values(v).forEach(collect);
  };
  collect(data);
}

const missing = [...referenced].filter(([p]) => !onDisk.has(p));
if (missing.length) {
  console.error("Referenced media is missing from public/:");
  for (const [p, where] of missing) console.error(`  ${p}  (${where})`);
  process.exit(1);
}

const unused = [...onDisk].filter((p) => p.lastIndexOf("/") > 0 && !referenced.has(p));
const mb = (paths) =>
  (paths.reduce((n, p) => n + statSync(join(publicDir, p)).size, 0) / 1e6).toFixed(1);
const used = [...referenced.keys()];
console.log(`media: ${used.length} referenced (${mb(used)} MB), ${unused.length} unused (${mb(unused)} MB)`);

if (prune) {
  for (const p of unused) rmSync(join(publicDir, p));
  console.log(`media: pruned ${unused.length} unused files from public/`);
}
