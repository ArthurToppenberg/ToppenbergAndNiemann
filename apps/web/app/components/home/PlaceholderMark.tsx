// Wraps text that is only a placeholder: a dashed yellow outline and a small label, so it is
// obvious on the page what still has to be replaced. Real content (show is false) is left as it is.
export function PlaceholderMark({ show, label, children }: { show?: boolean; label: string; children: React.ReactNode }) {
  if (!show) return <>{children}</>;
  return (
    <span className="inline-flex flex-col gap-1 border border-dashed border-signal px-3 py-2">
      <span className="font-display text-xs font-bold uppercase tracking-wider text-signal">{label}</span>
      <span>{children}</span>
    </span>
  );
}
