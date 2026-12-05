// Checks for what arrives from the browser.

export const NAME_MAX = 80;
/** Better Auth's own minimum for a new password. */
export const PASSWORD_MIN = 8;

export const cleanName = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name && name.length <= NAME_MAX ? name : null;
};

/** A design code is base64url, and even a rig using all the stock is a few hundred characters. */
export const isCode = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{1,4000}$/.test(value);

export const isId = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0 && (value as number) < 2 ** 31;

/** The address of the editor (or of `path`) with this saved design open. A malformed id is left out. */
export function editorHref(id: unknown, path = "/"): string {
  return isId(Number(id)) ? `${path}?id=${Number(id)}` : path;
}
