// Server only (reads the file system): call it from a server component such as the root layout.
import { readdirSync } from "node:fs";
import path from "node:path";
import { showPlaceholders } from "./dev";

/**
 * Every page under app/admin (found by its page.tsx), for the dev-server nav. Production builds get an
 * empty list: the admin pages stay unlinked there.
 */
export function adminPages(): { href: string; label: string }[] {
  if (!showPlaceholders) return [];
  const root = path.join(process.cwd(), "app", "admin");
  let files: string[];
  try {
    files = readdirSync(root, { recursive: true, encoding: "utf8" });
  } catch {
    return [];
  }
  return files
    .filter((file) => path.basename(file) === "page.tsx")
    .map((file) => {
      const segments = path.dirname(file).split(path.sep).filter((s) => s !== "." && !/^\(.*\)$/.test(s));
      return { href: ["/admin", ...segments].join("/"), label: segments.at(-1) ?? "admin" };
    })
    .filter(({ href }) => !href.includes("["))
    .sort((a, b) => a.href.localeCompare(b.href));
}
