import { steps } from "../lib/catalog";

// The order is real: an event runs through these four stages in sequence.
export function Steps() {
  return (
    <ol className="grid gap-px overflow-hidden border bg-border sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step, i) => (
        <li key={step.title} className="flex flex-col gap-4 bg-background p-6">
          <span className="font-display text-6xl font-black leading-none text-signal">
            {i + 1}
          </span>
          <h3 className="text-lg font-semibold leading-snug">{step.title}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">{step.body}</p>
        </li>
      ))}
    </ol>
  );
}
