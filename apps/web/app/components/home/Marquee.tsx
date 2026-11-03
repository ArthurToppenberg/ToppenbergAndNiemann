
// The page's one loud moment: the name and the claim travel across the full width.
// The words are listed once for screen readers; the loop is two copies so it never jumps.
export function Marquee({ words }: { words: string[] }) {
  const run = (
    <ul className="flex shrink-0 items-center gap-[0.5em] pr-[0.5em] step-giant">
      <li className="text-signal">Toppenberg &amp; Niemann</li>
      {words.map((word) => (
        <li key={word}>{word}</li>
      ))}
    </ul>
  );
  return (
    <section aria-label={words.join(", ")} className="marquee overflow-hidden bg-surface py-[3vw]">
      <div className="marquee-track" aria-hidden>
        {run}
        {run}
      </div>
    </section>
  );
}
