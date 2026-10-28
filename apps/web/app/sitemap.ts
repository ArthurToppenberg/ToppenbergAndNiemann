import type { MetadataRoute } from "next";
import { alternatesFor } from "./lib/metadata";
import { langs, routeKeys } from "./lib/i18n";

export default function sitemap(): MetadataRoute.Sitemap {
  return langs.flatMap((lang) =>
    routeKeys.map((route) => {
      const alt = alternatesFor(lang, route);
      return {
        url: alt.canonical as string,
        priority: route === "home" ? 1 : 0.7,
        alternates: { languages: alt.languages as Record<string, string> },
      };
    }),
  );
}
