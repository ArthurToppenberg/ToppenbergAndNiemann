// Placeholders (text, template packages, empty slots) are only there to show the owners what still has
// to be filled in. They exist on the dev server (`next dev`) and are left out of every production build.
export const showPlaceholders = process.env.NODE_ENV === "development";

/** The items that may be shown: placeholders are dropped unless this is the dev server. */
export const shown = <T extends { placeholder?: true }>(items: T[]): T[] =>
  showPlaceholders ? items : items.filter((item) => !item.placeholder);
