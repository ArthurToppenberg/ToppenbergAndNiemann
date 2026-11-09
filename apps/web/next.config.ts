import { readFileSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import {
  assertEventSlugs,
  defaultLang,
  eventHref,
  eventInternalPath,
  href,
  internalPath,
  langs,
  routeKeys,
} from "./app/lib/i18n.ts";

// Read as plain JSON: the config is loaded before the app's own module setup exists.
const eventSlugs: string[] = JSON.parse(readFileSync(path.join(__dirname, "app/lib/events.json"), "utf8")).map(
  (e: { slug: string }) => e.slug,
);
assertEventSlugs(eventSlugs);

const nextConfig: NextConfig = {
  output: "standalone",
  // Monorepo: without this, output file tracing only inspects apps/web and
  // misses `@app/ui` (workspace:*) and the root pnpm-lock.yaml — the traced
  // standalone server would fail to resolve its own workspace dependency.
  outputFileTracingRoot: path.join(__dirname, "../../"),
  // The default language (Danish) is served unprefixed: rewrite its public URLs onto
  // the internal /da/... routes, and send direct /da/... hits to the public URL.
  // `afterFiles` keeps public/ assets and the other app routes (robots, sitemap) untouched.
  async rewrites() {
    return {
      beforeFiles: [],
      // Every language, not only the default: an English slug that differs from its route folder
      // (equipment -> catalog) needs the same rewrite.
      afterFiles: langs
        .flatMap((lang) =>
          routeKeys.map((route) => ({ source: href(lang, route), destination: internalPath(lang, route) })),
        )
        .filter(({ source, destination }) => source !== destination)
        // Each event gets its own address at the root: /kampsax-winterfest, /en/kampsax-winterfest.
        .concat(
          langs.flatMap((lang) =>
            eventSlugs.map((slug) => ({ source: eventHref(lang, slug), destination: eventInternalPath(lang, slug) })),
          ),
        ),
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
  async redirects() {
    // Om os, Udstyr and the events list were folded into the home page: keep every old address
    // (current, renamed and the internal /da/… ones) pointing at the part of it that replaced them.
    const home = { da: href("da", "home"), en: href("en", "home") };
    const renamed = [
      { source: "/om-os", destination: home.da },
      { source: "/hvad-vi-tilbyder", destination: home.da },
      { source: "/da/about", destination: home.da },
      { source: "/en/about", destination: home.en },
      { source: "/about", destination: home.en },
      { source: "/en/what-we-bring", destination: home.en },
      { source: "/what-we-bring", destination: home.en },
      { source: "/udstyr", destination: `${home.da}#pakker` },
      { source: "/katalog", destination: `${home.da}#pakker` },
      { source: "/da/catalog", destination: `${home.da}#pakker` },
      { source: "/en/equipment", destination: `${home.en}#pakker` },
      { source: "/equipment", destination: `${home.en}#pakker` },
      { source: "/en/catalog", destination: `${home.en}#pakker` },
      { source: "/catalog", destination: `${home.en}#pakker` },
      { source: "/events", destination: `${home.da}#events` },
      { source: "/da/events", destination: `${home.da}#events` },
      { source: "/en/events", destination: `${home.en}#events` },
    ].map((r) => ({ ...r, permanent: true }));
    return [
      ...renamed,
      ...routeKeys.map((route) => ({
        source: internalPath(defaultLang, route),
        destination: href(defaultLang, route),
        permanent: true,
      })),
      // An event has one public address: send the internal /…/events/<slug> path there.
      ...langs.flatMap((lang) =>
        eventSlugs.map((slug) => ({
          source: eventInternalPath(lang, slug),
          destination: eventHref(lang, slug),
          permanent: true,
        })),
      ),
      // The site used to be English at the root: keep those old URLs working.
      ...routeKeys
        .map((route) => ({ route, legacy: href("en", route).replace(/^\/en/, "") || "/" }))
        .filter(({ route, legacy }) => legacy !== "/" && legacy !== href(defaultLang, route))
        .map(({ route, legacy }) => ({
          source: legacy,
          destination: href("en", route),
          permanent: true,
        })),
    ];
  },
  images: {
    // Photos in public/ are full-size camera exports; serve them resized as WebP.
    // WebP only: AVIF smooths away photographic grain (SSIM ~0.95 even at q100), WebP does not.
    formats: ["image/webp"],
    // One high quality for everything: Next coerces any other `quality` to the nearest entry.
    // q95 measured SSIM >= 0.99 against the originals, i.e. no visible loss.
    qualities: [95],
    // Optimized URLs aren't content-hashed, so keep this at a week rather than a year.
    minimumCacheTTL: 60 * 60 * 24 * 7,
  },
};

export default nextConfig;
