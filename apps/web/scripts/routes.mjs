// Prints every prerendered route after `next build`.
// Next.js collapses long generateStaticParams lists to "[+N more paths]" in its own
// summary and has no option to turn that off, so list the full set from the manifest.
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../.next/prerender-manifest.json", import.meta.url), "utf8"));

// Group concrete paths under the route they were generated from.
const bySource = new Map();
for (const [path, { srcRoute }] of Object.entries(manifest.routes)) {
  if (!bySource.has(srcRoute)) bySource.set(srcRoute, []);
  bySource.get(srcRoute).push(path);
}

const sources = [...bySource.keys()].sort();
const total = Object.keys(manifest.routes).length;
console.log(`\nAll prerendered routes (${total}):\n`);
sources.forEach((src, i) => {
  const last = i === sources.length - 1;
  const paths = bySource.get(src).sort();
  const grouped = paths.length > 1 || paths[0] !== src;
  console.log(`${last ? "└" : "├"} ${src}`);
  if (!grouped) return;
  paths.forEach((p, j) => {
    console.log(`${last ? " " : "│"} ${j === paths.length - 1 ? "└" : "├"} ${p}`);
  });
});
console.log();
