import { cn } from "@app/ui/lib/utils";

type LogoProps = {
  className?: string;
  size?: "sm" | "lg";
};

// Yellow name-plate. Colours are fixed (not theme tokens) so the plate looks
// the same in light and dark mode.
export function Logo({ className, size = "sm" }: LogoProps) {
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap bg-[#f5c242] font-sans font-extrabold uppercase text-[#171717]",
        size === "sm" &&
          "px-3 py-1 text-xs tracking-[0.2em] sm:text-sm",
        size === "lg" &&
          "px-4 py-2 text-lg tracking-[0.18em] sm:px-8 sm:py-3 sm:text-4xl",
        className,
      )}
    >
      Toppenberg &amp; Niemann
    </span>
  );
}
