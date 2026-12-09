import { Slider as SliderPrimitive } from "@base-ui/react/slider"
import { cn } from "../lib/utils"

/** A mixing-desk fader: a black slot, and a light grey cap with a line across its middle. */
function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  ...props
}: SliderPrimitive.Root.Props) {
  const _values = Array.isArray(value)
    ? value
    : Array.isArray(defaultValue)
      ? defaultValue
      : [min, max]

  return (
    <SliderPrimitive.Root
      className={cn("data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-full", className)}
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="edge"
      {...props}
    >
      <SliderPrimitive.Control className="relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-40 data-[orientation=vertical]:w-full data-[orientation=vertical]:flex-col">
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative grow rounded-sm bg-black ring-1 ring-white/15 select-none data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5"
        />
        {Array.from({ length: _values.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            className="block h-7 w-9 shrink-0 rounded-[3px] border border-black/70 bg-gradient-to-b from-zinc-100 via-zinc-300 to-zinc-400 shadow-[0_3px_5px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.8)] outline-none select-none after:absolute after:-inset-2 focus-visible:ring-3 focus-visible:ring-ring/60 active:brightness-95 disabled:pointer-events-none"
          >
            <span aria-hidden className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-zinc-700" />
          </SliderPrimitive.Thumb>
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
