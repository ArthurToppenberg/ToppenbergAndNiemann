// Renders the redesigned home page as Instagram stories (1080 × 1920 PNG), in Danish.
//
//   node scripts/stories-home.mjs        -> stories/home-{1..5}-*.png
//
// The look mirrors the site: a dark stage, tiles on 8px gaps, the yellow name-plate as the one
// accent, Libre Franklin for headings and Source Serif 4 for reading text. Copy comes from
// app/lib/dictionary.ts (da), so rerun this after the copy changes. Photos are the site's own.
// Needs Chromium (Playwright's, or CHROME=/path/to/chrome). Fonts are downloaded once into
// node_modules/.cache/stories-fonts. Instagram covers roughly the top 250 px and bottom 300 px,
// so text stays out of them; photos may run through them.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { getDictionary } = await import(pathToFileURL(join(root, "app/lib/dictionary.ts")).href);
const { siteUrl } = await import(pathToFileURL(join(root, "app/lib/site.ts")).href);
const { contact } = await import(pathToFileURL(join(root, "app/lib/contact.ts")).href);
const t = getDictionary("da");

// ---- chrome ----------------------------------------------------------------------------------
const findChrome = () => {
  if (process.env.CHROME) return process.env.CHROME;
  const base = join(homedir(), ".cache/ms-playwright");
  if (existsSync(base)) {
    for (const dir of readdirSync(base).filter((d) => d.startsWith("chromium-")).sort().reverse()) {
      const bin = join(base, dir, "chrome-linux64/chrome");
      if (existsSync(bin)) return bin;
    }
  }
  for (const bin of ["/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"]) if (existsSync(bin)) return bin;
  throw new Error("no Chromium found; set CHROME=/path/to/chrome");
};

// ---- fonts -----------------------------------------------------------------------------------
const fontDir = join(root, "node_modules/.cache/stories-fonts");
mkdirSync(fontDir, { recursive: true });
const fontFaces = [];
for (const [family, css, weight] of [
  ["libre-franklin", "Libre Franklin", 700],
  ["libre-franklin", "Libre Franklin", 800],
  ["hanken-grotesk", "Hanken Grotesk", 800],
  ["source-serif-4", "Source Serif 4", 400],
]) {
  const file = join(fontDir, `${family}-${weight}.woff2`);
  if (!existsSync(file)) {
    const url = `https://cdn.jsdelivr.net/fontsource/fonts/${family}@latest/latin-${weight}-normal.woff2`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`could not download ${url}: ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  fontFaces.push(`@font-face{font-family:"${css}";font-weight:${weight};src:url("${pathToFileURL(file).href}") format("woff2")}`);
}

// ---- look (mirrors app/globals.css) ----------------------------------------------------------
const C = { bg: "#0e0e0c", surface2: "#1f1f1c", surface3: "#2b2b27", fg: "#f3f3ef", signal: "#f5c242", ink: "#171717", bone: "#f3f3ef" };
const railTones = [
  { bg: C.bone, fg: C.ink },
  { bg: "#cfcdc3", fg: C.ink },
  { bg: "#9a988e", fg: C.ink },
  { bg: C.surface3, fg: C.fg },
];
const GAP = 8;
const W = 1080;
const H = 1920;
// Single quotes: these are interpolated into double-quoted style="" attributes.
const F = { franklin: "'Libre Franklin', sans-serif", hanken: "'Hanken Grotesk', sans-serif", serif: "'Source Serif 4', Georgia, serif" };

const photo = (path) => pathToFileURL(join(root, "public", path)).href;
const ev = (n) => photo(`events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_${String(n).padStart(3, "0")}.jpg`);
const DJ = photo("events/kampsax-sommerfest-2026/photos/toppenbergDJ.jpg");
const LIGHTS = photo("gear/lights/kampsax-sommerfest.jpeg");
const STAGE = photo("gear/truss/large-virtural-stage.jpg");

// A tile at an absolute position. `inner` is HTML; `css` extra declarations.
const tile = (x, y, w, h, inner = "", css = "") =>
  `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;overflow:hidden;${css}">${inner}</div>`;
// A photo tile. Event photos carry the photographer's credit in the bottom-left corner, so they
// are scaled up from the top edge to push it out of the frame; `credit: false` for the others.
const pic = (x, y, w, h, src, pos = "50% 50%", credit = true) =>
  tile(
    x, y, w, h,
    `<img src="${src}" style="width:100%;height:100%;object-fit:cover;object-position:${pos};display:block;${credit ? "transform:scale(1.13);transform-origin:50% 0;" : ""}">`,
  );
// Wordmark tile, identical to the site's logo plate.
const plate = (x, y, size, dark = false) => {
  const pad = Math.round(size * 0.55);
  return tile(
    x, y, 0, 0,
    `<span style="display:inline-block;white-space:nowrap;background:${dark ? C.ink : C.signal};color:${dark ? C.signal : C.ink};font:800 ${size}px/1 ${F.hanken};letter-spacing:.2em;text-transform:uppercase;padding:${pad}px ${pad}px ${pad}px ${pad}px">Toppenberg &amp; Niemann</span>`,
    "overflow:visible;",
  );
};
const text = (x, y, w, html, css) =>
  tile(x, y, w, 0, html, `overflow:visible;${css}`);

// ---- stories ---------------------------------------------------------------------------------
const inner = W - 2 * GAP; // 1064
const stories = [];

// 1. The name, the promise, the four things.
{
  const railW = (inner - 3 * GAP) / 4;
  stories.push({
    key: "1-navn",
    html: [
      tile(GAP, GAP, inner, 508, `<div style="padding:242px 0 0 38px;font:800 108px/1.05 ${F.hanken};letter-spacing:.2em;text-transform:uppercase;color:${C.ink};white-space:nowrap">Toppenberg<br>&amp; Niemann</div>`, `background:${C.signal}`),
      tile(GAP, 524, inner, 256, `<p style="margin:0;padding:40px 44px;font:700 82px/1.06 ${F.franklin};letter-spacing:-.03em;color:${C.fg}">${t.home.hero.statement.replace(" i ", "<br>i ")}</p>`, `background:${C.surface2}`),
      ...t.home.hero.parts.map((p, i) =>
        tile(GAP + i * (railW + GAP), 788, railW, 190, `<span style="position:absolute;left:20px;bottom:18px;font:700 38px/1 ${F.franklin};letter-spacing:-.01em;color:${railTones[i].fg}">${p.name}</span>`, `background:${railTones[i].bg}`),
      ),
      pic(GAP, 986, inner, H - GAP - 986, DJ, "40% 50%"),
    ],
  });
}

// 2. The whole night, one quote.
{
  const facts = t.home.hero.facts.slice(0, 3);
  const w3 = (inner - 2 * GAP) / 3;
  stories.push({
    key: "2-ét-tilbud",
    html: [
      plate(48, 250, 22),
      text(48, 350, 984, `<h2 style="margin:0;font:700 138px/.95 ${F.franklin};letter-spacing:-.035em;color:${C.fg}">${t.home.intro.heading.replace(". ", ".<br>")}</h2>`),
      text(48, 650, 900, `<p style="margin:0 0 22px;font:400 38px/1.4 ${F.serif};color:${C.fg}">${t.home.intro.captionA}</p><p style="margin:0;font:400 38px/1.4 ${F.serif};color:${C.fg}">${t.home.intro.captionB}</p>`),
      ...facts.map((f, i) =>
        tile(GAP + i * (w3 + GAP), 900, w3, 150, `<span style="position:absolute;left:20px;bottom:18px;font:700 40px/1 ${F.franklin};letter-spacing:-.01em;color:${railTones[i].fg}">${f}</span>`, `background:${railTones[i].bg}`),
      ),
      pic(GAP, 1058, inner, H - GAP - 1058, LIGHTS, "46% 50%", false),
    ],
  });
}

// 3. Four steps, from site visit to strike.
{
  const rowH = 250;
  const y0 = 560;
  const sources = [
    { src: STAGE, pos: "50% 55%", credit: false },
    { src: ev(49), pos: "60% 40%", credit: true },
    { src: ev(10), pos: "70% 35%", credit: true },
    { src: ev(100), pos: "50% 30%", credit: true },
  ];
  stories.push({
    key: "3-forløb",
    html: [
      plate(48, 250, 22),
      text(48, 345, 984, `<h2 style="margin:0;font:700 90px/.98 ${F.franklin};letter-spacing:-.03em;color:${C.fg}">${t.home.how.heading.replace("besigtigelse ", "besigtigelse<br>")}</h2>`),
      ...t.home.how.steps.flatMap((s, i) => {
        const y = y0 + i * (rowH + GAP);
        const tone = railTones[i];
        return [
          pic(GAP, y, 330, rowH, sources[i].src, sources[i].pos, sources[i].credit),
          tile(GAP + 330 + GAP, y, inner - 330 - GAP, rowH,
            `<div style="padding:30px 36px"><div style="font:700 46px/1.05 ${F.franklin};letter-spacing:-.025em;color:${tone.fg}">${s.lead}</div><p style="margin:14px 0 0;font:400 31px/1.38 ${F.serif};color:${tone.fg}">${s.body}</p></div>`,
            `background:${tone.bg}`),
        ];
      }),
    ],
  });
}

// 4. Past events.
{
  const half = (inner - GAP) / 2;
  stories.push({
    key: "4-events",
    html: [
      pic(GAP, GAP, half, 592, ev(64), "50% 40%"),
      pic(GAP + half + GAP, GAP, half, 592, ev(40), "50% 40%"),
      tile(GAP, 608, inner, 572,
        `<div style="padding:40px 44px"><h2 style="margin:0;font:800 196px/.92 ${F.franklin};letter-spacing:-.045em;color:${C.ink}">${t.home.gallery.lines.join("<br>")}</h2><p style="margin:26px 0 0;font:400 38px/1.35 ${F.serif};color:${C.ink};max-width:900px">${t.home.gallery.sentence}</p></div>`,
        `background:${C.signal}`),
      pic(GAP, 1188, half, H - GAP - 1188, ev(20), "50% 40%"),
      pic(GAP + half + GAP, 1188, half, H - GAP - 1188, ev(100), "50% 25%"),
    ],
  });
}

// 5. Ask for a quote.
{
  stories.push({
    key: "5-tilbud",
    bg: C.signal,
    html: [
      pic(GAP, GAP, inner, 612, LIGHTS, "50% 50%", false),
      text(48, 660, 984, `<h2 style="margin:0;font:800 176px/.92 ${F.franklin};letter-spacing:-.045em;color:${C.ink}">Løft din<br>næste fest.</h2>`),
      text(48, 1030, 900, `<p style="margin:0;font:400 40px/1.38 ${F.serif};color:${C.ink}">${t.cta.body}</p>`),
      tile(GAP, 1250, inner, 360,
        `<div style="padding:44px 44px 0"><div style="font:800 118px/1 ${F.franklin};letter-spacing:-.04em;color:${C.signal}">${siteUrl.replace(/^https?:\/\//, "")}</div><div style="margin-top:34px;font:700 44px/1.3 ${F.franklin};letter-spacing:-.015em;color:${C.fg}">${contact.phone}<br>${contact.email}</div></div>`,
        `background:${C.ink}`),
    ],
  });
}

// ---- render ----------------------------------------------------------------------------------
const chrome = findChrome();
const work = join(root, "node_modules/.cache/stories-html");
const outDir = join(root, "stories");
mkdirSync(work, { recursive: true });
mkdirSync(outDir, { recursive: true });
for (const s of stories) {
  const page = `<!doctype html><html lang="da"><meta charset="utf-8"><style>${fontFaces.join("")}*{box-sizing:border-box}html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:${s.bg ?? C.bg};-webkit-font-smoothing:antialiased}body{position:relative}</style><body>${s.html.join("")}</body></html>`;
  const htmlFile = join(work, `home-${s.key}.html`);
  const out = join(outDir, `home-${s.key}.png`);
  writeFileSync(htmlFile, page);
  execFileSync(chrome, [
    "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
    "--force-device-scale-factor=1", `--window-size=${W},${H}`, "--virtual-time-budget=4000",
    `--screenshot=${out}`, pathToFileURL(htmlFile).href,
  ], { stdio: ["ignore", "ignore", "ignore"] });
  console.log(out);
}
