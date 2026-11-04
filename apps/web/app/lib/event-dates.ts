import type { Lang } from "./i18n.ts";

const TIME_ZONE = "Europe/Copenhagen";

/** Today's date in Copenhagen as "YYYY-MM-DD". The server runs on UTC, so the zone must be explicit. */
export const todayInCopenhagen = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);

/** An event is still upcoming on the day it happens, and past from the day after. */
export const isUpcoming = (date: string, today = todayInCopenhagen()) => date >= today;

/** Whole days from `today` until `date` (0 on the day itself). Both are plain dates, compared as UTC midnights. */
export const daysUntil = (date: string, today = todayInCopenhagen()) =>
  Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);

const locale: Record<Lang, string> = { da: "da-DK", en: "en-GB" };

/** "fredag den 8. januar 2027" / "Friday 8 January 2027", or the short "8. jan. 2027" / "8 Jan 2027". */
export function formatEventDate(lang: Lang, date: string, style: "long" | "short" = "long") {
  const options: Intl.DateTimeFormatOptions =
    style === "long"
      ? { weekday: "long", day: "numeric", month: "long", year: "numeric" }
      : { day: "numeric", month: "short", year: "numeric" };
  return new Intl.DateTimeFormat(locale[lang], { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}
