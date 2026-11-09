// Danish is the default and lives at the site root; English lives under /en.
// Internal routes are app/[lang]/<route>; next.config.ts rewrites the unprefixed
// Danish URLs onto /da/... and redirects direct /da/... hits back to them.
export const langs = ["da", "en"] as const;
export type Lang = (typeof langs)[number];
export const defaultLang: Lang = "da";

export const isLang = (v: string): v is Lang => (langs as readonly string[]).includes(v);

/** A string in every supported language. */
export type L = Record<Lang, string>;
export const same = (s: string): L => ({ da: s, en: s });
export const byLang = (f: (lang: Lang) => string): L => ({ da: f("da"), en: f("en") });

// The site is one home page (packages + previous events), the event pages and a contact page.
// Om os, Udstyr and the events list were folded into the home page: next.config.ts redirects them.
export const routeKeys = ["home", "contact"] as const;
export type RouteKey = (typeof routeKeys)[number];

// URL slug per language. Internal folder names are the route keys.
const slugs: Record<RouteKey, L> = {
  home: same(""),
  contact: { da: "kontakt", en: "contact" },
};

/** Public URL path of a route in a language. */
export function href(lang: Lang, route: RouteKey): string {
  const slug = slugs[route][lang];
  const path = slug ? `/${slug}` : "";
  return lang === defaultLang ? path || "/" : `/${lang}${path}`;
}

/** Internal (rewrite target) path of a route in a language. */
export const internalPath = (lang: Lang, route: RouteKey) =>
  `/${lang}${route === "home" ? "" : `/${route}`}`;

/** Which route a pathname belongs to, whether public or internal. */
export function resolveRoute(pathname: string): RouteKey | undefined {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] && isLang(parts[0])) parts.shift();
  const slug = parts.join("/");
  if (!slug) return "home";
  return routeKeys.find((r) => langs.some((l) => slugs[r][l] === slug || r === slug));
}

// Event pages live at the root: tnevents.dk/<slug> in Danish, tnevents.dk/en/<slug> in English.
// Internally they are app/[lang]/events/[slug], reached through a rewrite per event (next.config.ts).

/** Public URL path of an event page. */
export const eventHref = (lang: Lang, slug: string) => (lang === defaultLang ? `/${slug}` : `/${lang}/${slug}`);

/** Internal (rewrite target) path of an event page. */
export const eventInternalPath = (lang: Lang, slug: string) => `/${lang}/events/${slug}`;

/**
 * The event slug a pathname points at, if it is one of `slugs`. Takes the public form
 * (/kampsax-winterfest, what the browser has) and the internal one (/da/events/kampsax-winterfest,
 * what the server sees while prerendering), so the server and client agree.
 */
export function eventSlugFromPath(pathname: string, slugs: readonly string[]): string | undefined {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] && isLang(parts[0])) parts.shift();
  if (parts.length === 2 && parts[0] === "events") parts.shift();
  return parts.length === 1 && slugs.includes(parts[0]) ? parts[0] : undefined;
}

// Pages that no longer exist but whose old addresses redirect (next.config.ts): an event must not take them.
export const retiredSlugs = ["om-os", "about", "hvad-vi-tilbyder", "what-we-bring", "udstyr", "equipment", "katalog", "catalog", "events"];

// Top-level names that already mean something: other pages, the language prefixes and folders in public/.
const reservedSlugs = new Set<string>([
  ...routeKeys.flatMap((route) => langs.map((lang) => slugs[route][lang])),
  ...routeKeys,
  ...langs,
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

/** Decimal number in the language's format: 2.5 -> "2,5" in Danish. */
export const num = (lang: Lang, n: number) => (lang === "da" ? String(n).replace(".", ",") : String(n));
export const metres = (lang: Lang, mm: number) => `${num(lang, mm / 1000)} m`;

/** Locale tags for <html lang> and Open Graph. */
export const localeTag: Record<Lang, string> = { da: "da-DK", en: "en-GB" };
