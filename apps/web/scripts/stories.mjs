// Renders the catalog photos as Instagram stories (1080 × 1920 PNG), one per gear category.
//
//   node scripts/stories.mjs            -> stories/{truss,speakers,lights}.png (English)
//
// Names and quantities come from app/lib/gear.ts, so rerun this after the inventory changes.
// Needs ImageMagick (`convert`) on the PATH. Fonts (the site's Big Shoulders + Hanken Grotesk)
// are downloaded once into node_modules/.cache/stories-fonts.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { sections } = await import(pathToFileURL(join(root, "app/lib/gear.ts")).href);
const { siteUrl } = await import(pathToFileURL(join(root, "app/lib/site.ts")).href);

// ---- look (mirrors app/globals.css) ----------------------------------------------------------
const BG = "#0e0e0c";
const FG = "#f1eee4";
const SIGNAL = "#f5c242";
const MUTED = "#a6a294";
const BORDER = "#2c2c27";

const W = 1080;
const H = 1920;
const MARGIN = 60;
const GAP = 24;
const TOP = 240; // Instagram's UI covers roughly the top 250 px ...
const BOTTOM_LIMIT = H - 300; // ... and the bottom 300 px, so nothing is placed there.

// ---- fonts -----------------------------------------------------------------------------------
const fontDir = join(root, "node_modules/.cache/stories-fonts");
const fontFiles = {
  display: ["big-shoulders", 900],
  body: ["hanken-grotesk", 600],
};
const font = {};
mkdirSync(fontDir, { recursive: true });
for (const [key, [family, weight]] of Object.entries(fontFiles)) {
  const file = join(fontDir, `${family}-${weight}.woff`);
  if (!existsSync(file)) {
    const url = `https://cdn.jsdelivr.net/fontsource/fonts/${family}@latest/latin-${weight}-normal.woff`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`could not download ${url}: ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  font[key] = file;
}

const magick = (args) => execFileSync("convert", args, { stdio: ["ignore", "pipe", "inherit"] });

const widths = new Map();
const textWidth = (fontFile, size, text) => {
  const key = `${fontFile}|${size}|${text}`;
  if (!widths.has(key)) {
    const out = magick(["-font", fontFile, "-pointsize", String(size), `label:${text}`, "-format", "%w", "info:"]);
    widths.set(key, Number(out.toString()));
  }
  return widths.get(key);
};

const wrap = (fontFile, size, text, maxWidth) => {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(fontFile, size, next) > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
};

// ---- stories ---------------------------------------------------------------------------------
// crop = { cx, cy, w } is a window into the 1600 × 1000 source photo, centred on the object and
// `w` source pixels wide; its height follows from the tile's aspect ratio. Every photo has a
// "TOPPENBERG & NIEMANN" badge in the bottom-left corner (below y ≈ 910), so all crops stay above
// that and the badge never shows up on the story. `badge: "top-left"` moves the quantity tag
// off the bottom-right corner when the object reaches into it.
const stories = [
  {
    key: "truss",
    section: "Truss",
    title: { da: "Truss", en: "Truss" },
    unit: { da: "dele", en: "pieces" },
    rows: [
      [{ file: "truss-straight-section.jpg", cols: 1, h: 540, crop: { cx: 804, cy: 500, w: 1300 } }],
      [
        { file: "truss-corner-2way-90deg.jpg", cols: 3, h: 228, crop: { cx: 804, cy: 530, w: 933 } },
        { file: "truss-junction-3way-t.jpg", cols: 3, h: 228, crop: { cx: 812, cy: 540, w: 950 } },
        { file: "truss-junction-4way-nixpro.jpg", cols: 3, h: 228, crop: { cx: 790, cy: 520, w: 1000 } },
      ],
    ],
  },
  {
    key: "speakers",
    section: "Sound",
    title: { da: "Højttalere", en: "Speakers" },
    unit: { da: "højttalere", en: "speakers" },
    rows: [
      [{ file: "jbl-active-speaker.jpg", cols: 1, h: 440, crop: { cx: 800, cy: 526, w: 1550 } }],
      [{ file: "subwoofer-cabinet.jpg", cols: 1, h: 440, crop: { cx: 800, cy: 526, w: 1550 } }],
    ],
  },
  {
    key: "lights",
    section: "Lights",
    title: { da: "Lys", en: "Lights" },
    unit: { da: "lys", en: "lights" },
    rows: [
      [
        { file: "prolights-fury-400s-moving-head.jpg", cols: 2, h: 260, crop: { cx: 804, cy: 525, w: 1300 } },
        { file: "led-flat-par-rgb.jpg", cols: 2, h: 260, crop: { cx: 800, cy: 525, w: 1300 } },
      ],
      [
        { file: "euro-light-long.jpg", cols: 2, h: 260, crop: { cx: 804, cy: 480, w: 1400 }, badge: "top-left" },
        { file: "euro-light-short.jpg", cols: 2, h: 260, crop: { cx: 812, cy: 480, w: 1400 } },
      ],
      [{ file: "stariville.jpg", cols: 1, h: 250, crop: { cx: 792, cy: 680, w: 1400 } }],
    ],
  },
];

const QTY_SIZE = 60;
const NAME_SIZE = 32;
const LINE = 46;

function render(story, lang) {
  const section = sections.find((s) => s.title.en === story.section);
  if (!section) throw new Error(`no "${story.section}" section in gear.ts`);
  const byFile = new Map();
  for (const item of section.items) {
    const file = item.src.split("/").pop();
    byFile.set(file, [...(byFile.get(file) ?? []), item]);
  }
  const used = new Set(story.rows.flat().map((t) => t.file));
  for (const file of byFile.keys()) {
    if (!used.has(file)) throw new Error(`${story.key}: ${file} is in gear.ts but not in the story layout`);
  }

  const total = section.items.reduce((n, i) => n + (i.quantity ?? 0), 0);
  const args = ["-size", `${W}x${H}`, `xc:${BG}`];
  const text = (fontFile, size, color, x, y, s, extra = []) =>
    args.push("-stroke", "none", "-fill", color, "-font", fontFile, "-pointsize", String(size), "-gravity", "NorthWest", ...extra, "-annotate", `+${x}+${y}`, s, "-kerning", "0");

  // header
  text(font.body, 26, SIGNAL, MARGIN, TOP, "TOPPENBERG & NIEMANN", ["-kerning", "5"]);
  const url = siteUrl.replace(/^https?:\/\//, "").toUpperCase();
  text(font.body, 26, MUTED, W - MARGIN - textWidth(font.body, 26, url) - url.length * 5, TOP, url, ["-kerning", "5"]);
  text(font.display, 170, FG, MARGIN - 6, TOP + 28, story.title[lang].toUpperCase());
  text(font.display, 52, SIGNAL, MARGIN, TOP + 218, `${total} ${story.unit[lang]}`.toUpperCase(), ["-kerning", "2"]);

  let y = TOP + 300;
  story.rows.forEach((row, r) => {
    if (r > 0) y += GAP + 8;
    const rowCols = row[0].cols;
    const tileW = Math.floor((W - 2 * MARGIN - (rowCols - 1) * GAP) / rowCols);
    const tileH = row[0].h;

    const captions = row.map((tile) => {
      const items = byFile.get(tile.file);
      if (!items) throw new Error(`${story.key}: ${tile.file} is not in gear.ts`);
      // One item: its quantity sits on the photo, like the site's cards. Several items share
      // the photo: list each as "qty × name" underneath.
      if (items.length === 1) {
        return { badge: items[0].quantity, lines: wrap(font.body, NAME_SIZE, items[0].name[lang], tileW).map((t) => ({ t })) };
      }
      return {
        lines: items.flatMap((i) =>
          wrap(font.body, NAME_SIZE, i.name[lang], tileW - 100).map((t, n) => ({ t, qty: n === 0 ? i.quantity : undefined })),
        ),
      };
    });
    const captionH = Math.max(...captions.map((c) => c.lines.length)) * LINE;

    row.forEach((tile, i) => {
      const x = MARGIN + i * (tileW + GAP);
      const cropW = tile.crop.w;
      const cropH = Math.round((cropW * tileH) / tileW);
      const left = Math.round(tile.crop.cx - cropW / 2);
      const top = Math.round(tile.crop.cy - cropH / 2);
      if (left < 0 || top < 0 || left + cropW > 1600 || top + cropH > 1000) throw new Error(`${tile.file}: crop leaves the photo`);
      if (top + cropH > 910 && left < 420) throw new Error(`${tile.file}: crop would include the baked-in badge`);

      args.push(
        "(", join(root, "public", byFile.get(tile.file)[0].src),
        "-crop", `${cropW}x${cropH}+${left}+${top}`, "+repage", "-resize", `${tileW}x${tileH}!`, ")",
        "-gravity", "NorthWest", "-geometry", `+${x}+${y}`, "-composite",
        "-fill", "none", "-stroke", BORDER, "-strokewidth", "2",
        "-draw", `rectangle ${x + 1},${y + 1} ${x + tileW - 2},${y + tileH - 2}`,
      );

      const cap = captions[i];
      if (cap.badge !== undefined) {
        const label = `${cap.badge}×`;
        const w = textWidth(font.display, QTY_SIZE, label) + 28;
        const bh = QTY_SIZE + 6;
        const bx = tile.badge === "top-left" ? x + 1 : x + tileW - w;
        const by = tile.badge === "top-left" ? y + 1 : y + tileH - bh;
        args.push("-stroke", "none", "-fill", `${BG}d9`, "-draw", `rectangle ${bx},${by} ${bx + w - 1},${by + bh - 1}`);
        text(font.display, QTY_SIZE, SIGNAL, bx + 14, by - 2, label);
      }
      cap.lines.forEach((line, n) => {
        const ly = y + tileH + 14 + n * LINE;
        if (line.qty !== undefined) text(font.display, 52, SIGNAL, x, ly - 6, `${line.qty}×`);
        text(font.body, NAME_SIZE, FG, cap.badge === undefined ? x + 100 : x, ly, line.t);
      });
    });
    y += tileH + 14 + captionH;
  });

  if (y > BOTTOM_LIMIT) throw new Error(`${story.key}/${lang}: content ends at y=${y}, inside the bottom safe zone (${BOTTOM_LIMIT})`);

  const out = join(root, "stories", `${story.key}.png`);
  mkdirSync(dirname(out), { recursive: true });
  magick([...args, "-strip", out]);
  console.log(`${out} (content ends at y=${y})`);
}

for (const lang of ["en"]) for (const story of stories) render(story, lang);
