import type { Metadata } from "next";
import { eventHref, paths } from "./routes.ts";
import { siteUrl } from "./site.ts";

const absolute = (path: string) => `${siteUrl}${path === "/" ? "" : path}`;

export function pageMetadata(
  path: (typeof paths)[keyof typeof paths],
  { title, description, absoluteTitle = false }: { title: string; description: string; absoluteTitle?: boolean },
): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} — Toppenberg & Niemann`;
  return {
    title: absoluteTitle ? { absolute: fullTitle } : title,
    description,
    alternates: { canonical: absolute(path) },
    // A page-level openGraph replaces the layout's wholesale, so it is complete here.
    openGraph: {
      type: "website",
      siteName: "Toppenberg & Niemann",
      locale: "da-DK",
      url: absolute(path),
      title: fullTitle,
      description,
      images: [{ url: "/hero/hero-poster.jpg" }],
    },
  };
}

export function eventMetadata(
  slug: string,
  { title, description, image }: { title: string; description: string; image?: string },
): Metadata {
  const fullTitle = `${title} — Toppenberg & Niemann`;
  const url = absolute(eventHref(slug));
  // Social networks do not show SVGs, so the placeholder falls back to the site's own preview.
  const preview = image && !image.endsWith(".svg") ? image : "/hero/hero-poster.jpg";
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "Toppenberg & Niemann",
      locale: "da-DK",
      url,
      title: fullTitle,
      description,
      images: [{ url: preview }],
    },
  };
}
