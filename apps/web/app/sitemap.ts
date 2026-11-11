import type { MetadataRoute } from "next";
import { events } from "./lib/events";
import { eventHref, paths } from "./lib/routes";
import { siteUrl } from "./lib/site";

const url = (path: string) => `${siteUrl}${path === "/" ? "" : path}`;

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: url(paths.home), priority: 1 },
    { url: url(paths.contact), priority: 0.7 },
    { url: url(paths.dj), priority: 0.7 },
    ...events.map((event) => ({ url: url(eventHref(event.slug)), priority: 0.6 })),
  ];
}
