import { parseSummary } from "../lib/event-summary";

// The written summary of an event page: facts (place, date, time, ...) as an icon list, the rest as
// readable paragraphs, and the English copy under its own heading.
export function EventSummary({ summary }: { summary: string }) {
  const { sections, hasEnglish } = parseSummary(summary);
  return (
    <div className="flex max-w-[60ch] flex-col gap-12 text-lg leading-relaxed">
      {hasEnglish && (
        <a href="#english" className="-mb-6 font-display text-base font-bold underline underline-offset-4 hover:text-signal">
          English version ↓
        </a>
      )}
      {sections.map((section, s) => (
        <div
          key={section.id ?? s}
          id={section.id}
          className="flex scroll-mt-24 flex-col gap-5"
        >
          {section.label && <h2 className="font-display text-xl font-bold text-signal">{section.label}</h2>}
          {section.blocks.map((block, b) =>
            block.type === "facts" ? (
              <ul key={b} className="flex flex-col gap-3 bg-surface-2 p-5 sm:p-6">
                {block.items.map((item, i) => (
                  <li key={i} className="flex items-baseline gap-4">
                    <span aria-hidden className="w-7 shrink-0 text-center text-2xl leading-none">
                      {item.icon}
                    </span>
                    <span className="min-w-0 break-words font-medium">{item.text}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p key={b}>{block.text}</p>
            ),
          )}
        </div>
      ))}
    </div>
  );
}
