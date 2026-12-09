import { Sun, Zap } from "lucide-react";
import type { ChannelFunction } from "@app/fixtures";

/** The colour each colour channel is shown with. */
const CHANNEL_COLORS: Partial<Record<ChannelFunction, string>> = { red: "#ef4444", green: "#22c55e", blue: "#3b82f6" };

/** The mark in front of a channel: a lit lamp for a colour, an icon for the rest. */
export function ChannelIcon({ function: fn }: { function: ChannelFunction }) {
  const color = CHANNEL_COLORS[fn];
  return (
    <span aria-hidden className="flex size-5 shrink-0 items-center justify-center rounded-[2px] border border-black bg-zinc-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
      {color ? (
        <span className="size-2.5 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
      ) : fn === "dimmer" ? (
        <Sun className="size-3 text-amber-300" />
      ) : (
        <Zap className="size-3 text-sky-300" />
      )}
    </span>
  );
}
