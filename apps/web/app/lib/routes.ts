// The site is Danish only. It is one home page (packages + events), the event pages, a DJ page and a contact page.
// Om os, Udstyr and the events list were folded into the home page: next.config.ts redirects them.
//
// Event pages live at the root: tnevents.dk/<slug>, served by app/[slug]/page.tsx.

export const paths = { home: "/", contact: "/kontakt", dj: "/dj", editor: "/editor", venues: "/venue", saxen: "/venue/saxen" } as const;

/** Public URL path of an event page. */
export const eventHref = (slug: string) => `/${slug}`;

// Pages that no longer exist but whose old addresses redirect (next.config.ts): an event must not take them.
export const retiredSlugs = ["om-os", "about", "hvad-vi-tilbyder", "what-we-bring", "udstyr", "equipment", "katalog", "catalog", "events"];

// Top-level names that already mean something: other pages, the old language prefixes and folders in public/.
const reservedSlugs = new Set<string>([
  "kontakt",
  "dj",
  "editor",
  "venue",
  "contact",
  "admin",
  "da",
  "en",
  ...retiredSlugs,
  "gear",
  "hero",
  "api",
  "sitemap.xml",
  "robots.txt",
  "placeholder.svg",
]);

/** Throws if an event slug is malformed, repeated, or would shadow a real page or folder. */
export function assertEventSlugs(eventSlugs: readonly string[]) {
  const seen = new Set<string>();
  for (const slug of eventSlugs) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error(`Event slug "${slug}" must be lowercase letters, digits and dashes`);
    if (reservedSlugs.has(slug)) throw new Error(`Event slug "${slug}" is already used by a page or folder`);
    if (seen.has(slug)) throw new Error(`Event slug "${slug}" is used twice`);
    seen.add(slug);
  }
}

/** Decimal number in Danish format: 2.5 -> "2,5". */
export const num = (n: number) => String(n).replace(".", ",");
export const metres = (mm: number) => `${num(mm / 1000)} m`;
