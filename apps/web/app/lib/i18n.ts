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

export const routeKeys = ["home", "what-we-bring", "catalog", "events", "contact"] as const;
export type RouteKey = (typeof routeKeys)[number];

// URL slug per language. Internal folder names are the route keys.
const slugs: Record<RouteKey, L> = {
  home: same(""),
  "what-we-bring": { da: "hvad-vi-tilbyder", en: "what-we-bring" },
  catalog: { da: "katalog", en: "catalog" },
  events: same("events"),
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

/** Decimal number in the language's format: 2.5 -> "2,5" in Danish. */
export const num = (lang: Lang, n: number) => (lang === "da" ? String(n).replace(".", ",") : String(n));
export const metres = (lang: Lang, mm: number) => `${num(lang, mm / 1000)} m`;

/** Locale tags for <html lang> and Open Graph. */
export const localeTag: Record<Lang, string> = { da: "da-DK", en: "en-GB" };
