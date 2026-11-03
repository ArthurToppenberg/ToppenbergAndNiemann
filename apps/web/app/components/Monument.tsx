import { cn } from "@app/ui/lib/utils";

// The logo's own lettering (Hanken Grotesk, extra bold, uppercase, wide tracking) enlarged until it
// is architecture. It is sized in container units, so whatever holds it (the hero band, the footer)
// decides how wide it runs; in a narrow container it stacks on two lines and grows to fill the width.
// The parent needs `@container`.
export function Monument({ className, as: Tag = "span" }: { className?: string; as?: "span" | "h1" }) {
  return (
    <Tag
      className={cn(
        "-mr-[0.2em] block font-sans text-[length:6.1cqw] font-extrabold uppercase leading-none tracking-[0.2em] @max-2xl:text-[length:10.2cqw] @max-2xl:leading-[1.05]",
        className,
      )}
    >
      <span className="whitespace-nowrap @max-2xl:block">Toppenberg</span>{" "}
      <span className="whitespace-nowrap @max-2xl:block">&amp; Niemann</span>
    </Tag>
  );
}
