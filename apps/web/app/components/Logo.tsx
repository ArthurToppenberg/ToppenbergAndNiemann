import { cn } from "@app/ui/lib/utils";

type LogoProps = {
  className?: string;
};

// Yellow name-plate. Colours are fixed (not theme tokens) so the plate looks
// the same in light and dark mode.
export function Logo({ className }: LogoProps) {
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap bg-[#f5c242] font-sans font-extrabold uppercase text-[#171717]",
        "px-3 py-1 text-xs tracking-[0.2em] sm:text-sm",
        className,
      )}
    >
      Toppenberg &amp; Niemann
    </span>
  );
}
