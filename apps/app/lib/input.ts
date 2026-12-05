// Checks for what arrives from the browser.
import { SECTION_SLUGS } from "./sections.ts";

export const NAME_MAX = 80;
/** Better Auth's own minimum for a new password. */
export const PASSWORD_MIN = 8;

export const cleanName = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name && name.length <= NAME_MAX ? name : null;
};

/** A truss code is base64url, "" when empty, and even a rig using all the stock is a few hundred characters. */
export const isCode = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{0,4000}$/.test(value);

export const isId = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0 && (value as number) < 2 ** 31;

const PAGE = new RegExp(`^/(univers/\\d{1,10}(/(${SECTION_SLUGS.filter(Boolean).join("|")}))?)?$`);

/** Where to go after logging in: one of tn app's own pages, or else the front page. */
export const safeNext = (value: unknown): string => (typeof value === "string" && PAGE.test(value) ? value : "/");

/** The address of `path` that leads on to `next` afterwards. */
export function withNext(path: "/login" | "/password", next: unknown): string {
  const to = safeNext(next);
  return to === "/" ? path : `${path}?next=${encodeURIComponent(to)}`;
}
