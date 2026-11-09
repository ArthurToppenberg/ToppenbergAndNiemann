import type { Metadata } from "next";
import { eventHref, href, langs, localeTag, defaultLang, type Lang, type RouteKey } from "./i18n.ts";
import { siteUrl } from "./site.ts";

const absolute = (lang: Lang, route: RouteKey) => `${siteUrl}${href(lang, route) === "/" ? "" : href(lang, route)}`;

/** Canonical + hreflang alternates for a route, shared by pages and the sitemap. */
export const alternatesFor = (lang: Lang, route: RouteKey): NonNullable<Metadata["alternates"]> => ({
  canonical: absolute(lang, route),
  languages: {
    ...Object.fromEntries(langs.map((l) => [l, absolute(l, route)])),
    "x-default": absolute(defaultLang, route),
  },
});

export function pageMetadata(
  lang: Lang,
  route: RouteKey,
  { title, description, absoluteTitle = false }: { title: string; description: string; absoluteTitle?: boolean },
): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} — Toppenberg & Niemann`;
  return {
    title: absoluteTitle ? { absolute: fullTitle } : title,
    description,
    alternates: alternatesFor(lang, route),
    // A page-level openGraph replaces the layout's wholesale, so it is complete here.
    openGraph: {
      type: "website",
      siteName: "Toppenberg & Niemann",
      locale: localeTag[lang],
      url: absolute(lang, route),
      title: fullTitle,
      description,
      images: [{ url: "/hero/hero-poster.jpg" }],
    },
  };
}

const absoluteEvent = (lang: Lang, slug: string) => `${siteUrl}${eventHref(lang, slug)}`;

/** Canonical + hreflang alternates for an event page. */
export const eventAlternatesFor = (lang: Lang, slug: string): NonNullable<Metadata["alternates"]> => ({
  canonical: absoluteEvent(lang, slug),
  languages: {
    ...Object.fromEntries(langs.map((l) => [l, absoluteEvent(l, slug)])),
    "x-default": absoluteEvent(defaultLang, slug),
  },
});

export function eventMetadata(
  lang: Lang,
  slug: string,
  { title, description, image }: { title: string; description: string; image?: string },
): Metadata {
  const fullTitle = `${title} — Toppenberg & Niemann`;
  // Social networks do not show SVGs, so the placeholder falls back to the site's own preview.
  const preview = image && !image.endsWith(".svg") ? image : "/hero/hero-poster.jpg";
  return {
    title,
    description,
    alternates: eventAlternatesFor(lang, slug),
    openGraph: {
      type: "website",
      siteName: "Toppenberg & Niemann",
      locale: localeTag[lang],
      url: absoluteEvent(lang, slug),
      title: fullTitle,
      description,
      images: [{ url: preview }],
    },
  };
}
