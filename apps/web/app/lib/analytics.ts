declare global {
  interface Window {
    umami?: { track: (event: string, data?: Record<string, string | number>) => void };
  }
}

// Umami is loaded separately and may be absent (ad blocker, dev); tracking must never throw.
export const track = (event: string) => window.umami?.track(event);
