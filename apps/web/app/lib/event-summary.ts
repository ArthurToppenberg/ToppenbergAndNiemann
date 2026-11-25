// An event summary is pasted from Facebook: plain lines, "📍 fact" lines, and a "#ENGLISH" marker before the
// English copy. This turns that text into blocks the pages can lay out properly.

export type SummaryBlock =
  | { type: "text"; text: string }
  | { type: "facts"; items: { icon: string; text: string }[] };

export type SummarySection = { id?: string; label?: string; blocks: SummaryBlock[] };

const FACT = /^(\p{Extended_Pictographic}️?)\s+(.+)$/u;
const ENGLISH_MARKER = /^#\s*english$/i;
const ENGLISH_HINT = /^english version below/i;

// The summary split into its language sections (the English one only when a "#ENGLISH" line is present).
// The "English version below!" hint is dropped: the page links to the English section itself.
export function parseSummary(summary: string): { sections: SummarySection[]; hasEnglish: boolean } {
  const sections: SummarySection[] = [{ blocks: [] }];
  let hasEnglish = false;
  for (const raw of summary.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (ENGLISH_MARKER.test(line)) {
      hasEnglish = true;
      sections.push({ id: "english", label: "English", blocks: [] });
      continue;
    }
    if (ENGLISH_HINT.test(line)) continue;
    const blocks = sections[sections.length - 1].blocks;
    const last = blocks[blocks.length - 1];
    const fact = FACT.exec(line);
    if (fact) {
      const item = { icon: fact[1], text: fact[2] };
      if (last?.type === "facts") last.items.push(item);
      else blocks.push({ type: "facts", items: [item] });
    } else {
      blocks.push({ type: "text", text: line });
    }
  }
  return { sections: sections.filter((s) => s.blocks.length > 0), hasEnglish };
}

// A short plain-text teaser for cards: the first full sentence-style paragraph of the first section,
// skipping the fact lines and the short lead-in lines.
export function summaryExcerpt(summary: string): string {
  const [first] = parseSummary(summary).sections;
  const paragraph = first?.blocks.find((b) => b.type === "text" && b.text.length > 80);
  if (paragraph?.type === "text") return paragraph.text;
  return first?.blocks.flatMap((b) => (b.type === "text" ? [b.text] : [])).join(" ") ?? "";
}
