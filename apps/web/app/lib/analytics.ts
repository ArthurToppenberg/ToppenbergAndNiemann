type EventData = Record<string, string | number | boolean>;

declare global {
  interface Window {
    umami?: { track: (event: string, data?: EventData) => void };
  }
}

// Umami is loaded separately and may be absent (ad blocker, dev); tracking must never throw.
export const track = (event: string, data?: EventData) => window.umami?.track(event, data);

// Rough size bucket instead of the typed number, so no free-text value reaches analytics.
export function guestBucket(raw: FormDataEntryValue | null): string {
  const n = parseInt(String(raw ?? "").replace(/\D/g, ""), 10);
  if (!Number.isFinite(n) || n <= 0) return "unknown";
  if (n < 50) return "<50";
  if (n < 100) return "50-99";
  if (n < 200) return "100-199";
  if (n < 500) return "200-499";
  return "500+";
}

// Whole days from today until an <input type="date"> value (YYYY-MM-DD), or null if empty/invalid.
export function daysUntil(raw: FormDataEntryValue | null): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(raw ?? ""));
  if (!m) return null;
  const target = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86_400_000);
}
