import { readFileSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import { assertEventSlugs } from "./app/lib/routes.ts";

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
    // The site used to have an English version under /en and a /da prefix, and Om os, Udstyr and the
    // events list were folded into the home page. Every old address goes straight to its Danish
    // replacement in one hop.
    const redirects = [
      // Old language prefixes.
      { source: "/en", destination: "/" },
      { source: "/da", destination: "/" },
      { source: "/en/contact", destination: "/kontakt" },
      { source: "/da/contact", destination: "/kontakt" },
      { source: "/da/kontakt", destination: "/kontakt" },
      { source: "/contact", destination: "/kontakt" },
      // Old addresses of pages that became sections of the home page.
      { source: "/om-os", destination: "/" },
      { source: "/hvad-vi-tilbyder", destination: "/" },
      { source: "/about", destination: "/" },
      { source: "/da/about", destination: "/" },
      { source: "/en/about", destination: "/" },
      { source: "/what-we-bring", destination: "/" },
      { source: "/en/what-we-bring", destination: "/" },
      { source: "/udstyr", destination: "/#pakker" },
      { source: "/katalog", destination: "/#pakker" },
      { source: "/equipment", destination: "/#pakker" },
      { source: "/catalog", destination: "/#pakker" },
      { source: "/da/catalog", destination: "/#pakker" },
      { source: "/en/equipment", destination: "/#pakker" },
      { source: "/en/catalog", destination: "/#pakker" },
      { source: "/events", destination: "/#events" },
      { source: "/da/events", destination: "/#events" },
      { source: "/en/events", destination: "/#events" },
      // An event has one public address, /<slug>: send the old /da/<slug>, /en/<slug> and
      // /{da,en}/events/<slug> forms there.
      ...eventSlugs.flatMap((slug) => [
        { source: `/da/${slug}`, destination: `/${slug}` },
        { source: `/en/${slug}`, destination: `/${slug}` },
        { source: `/da/events/${slug}`, destination: `/${slug}` },
        { source: `/en/events/${slug}`, destination: `/${slug}` },
      ]),
    ];
    return redirects.map((r) => ({ ...r, permanent: true }));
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
