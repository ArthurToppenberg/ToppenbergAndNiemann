import { cn } from "@app/ui/lib/utils";

/** A DMX address is set on a fixture's DIP switches as a binary number: switch 1 is worth 1, switch 2 is worth 2, switch 3 is worth 4, and so on up to switch 9, which is worth 256. A switch is on when it is up. */
export const DIP_SWITCHES = 9;

/** Which of the switches are on for `address`, from switch 1. */
export const dipsFor = (address: number) => Array.from({ length: DIP_SWITCHES }, (_, i) => (address & (1 << i)) !== 0);

/** The DIP switches of a fixture, as they are set for `address`: on is up. */
export function Dips({ address, className }: { address: number; className?: string }) {
  return (
    <div className={cn("flex gap-0.5 tabular-nums", className)}>
      {dipsFor(address).map((on, i) => (
        <div key={i} className="flex flex-col items-center gap-0.5">
          <div className={cn("flex h-5 w-2.5 flex-col rounded-[2px] border border-black bg-zinc-800 p-px", on ? "justify-start" : "justify-end")}>
            <div className={cn("h-2 w-full rounded-[1px]", on ? "bg-signal" : "bg-zinc-400")} />
          </div>
          <span className="text-[8px] leading-none text-muted-foreground">{i + 1}</span>
        </div>
      ))}
    </div>
  );
}
