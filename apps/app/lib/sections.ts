// The parts of a universe and their addresses. Used by server and browser.

/** The last part of each section's address; the stage is the universe's own. In the order they are worked through. */
export const SECTION_SLUGS = ["", "konfiguration", "programmering", "performance"] as const;

export type SectionSlug = (typeof SECTION_SLUGS)[number];

export const isSectionSlug = (value: string): value is SectionSlug => (SECTION_SLUGS as readonly string[]).includes(value);

export const sectionPath = (universeId: number | string, slug: SectionSlug = "") => `/univers/${universeId}${slug && `/${slug}`}`;
