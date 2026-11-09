"use client";

import { cn } from "@app/ui/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { getDictionary } from "../lib/dictionary";
import { eventHref, eventSlugFromPath, href, resolveRoute, type Lang } from "../lib/i18n";
import { Logo } from "./Logo";

// An ordinary sticky bar: the logo, the two things the site is about (they are sections of the home
// page, so from other pages the links go there), one action and the language switch.
export function SiteHeader({ lang, eventSlugs }: { lang: Lang; eventSlugs: string[] }) {
  const t = getDictionary(lang);
  const otherLang: Lang = lang === "da" ? "en" : "da";
  const pathname = usePathname();
  // The language switch keeps you where you are: on the same event, or the same page.
  const eventSlug = eventSlugFromPath(pathname, eventSlugs);
  const current = resolveRoute(pathname) ?? "home";
  const home = href(lang, "home");
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);
  const link = "self-start py-3 font-medium text-foreground/75 transition-colors hover:text-foreground md:py-1";

  return (
    <header className="sticky top-0 z-50 w-full bg-background">
      <nav className="frame flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-4">
        <Link href={home} aria-label="Toppenberg & Niemann" className="transition-opacity hover:opacity-85" onClick={close}>
          <Logo />
        </Link>
        <button
          type="button"
          className="-mr-2 inline-flex size-11 items-center justify-center text-foreground md:hidden"
          aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
          aria-expanded={menuOpen}
          aria-controls="site-nav-links"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
        <div
          id="site-nav-links"
          className={cn(
            "w-full flex-col items-stretch gap-1 pb-3 font-display text-base md:flex md:w-auto md:flex-row md:items-center md:gap-8 md:pb-0",
            menuOpen ? "flex" : "hidden",
          )}
        >
          <Link href={`${home}#pakker`} onClick={close} className={link}>
            {t.nav.packages}
          </Link>
          <Link href={`${home}#events`} onClick={close} className={link}>
            {t.nav.events}
          </Link>
          <Link
            href={href(lang, "contact")}
            data-umami-event="header-get-quote"
            onClick={close}
            className="mt-2 inline-flex h-12 items-center justify-center bg-signal px-5 font-bold text-ink transition-transform active:scale-[0.97] md:mt-0 md:h-10"
          >
            {t.nav.getQuote}
          </Link>
          <Link
            href={eventSlug ? eventHref(otherLang, eventSlug) : href(otherLang, current)}
            hrefLang={otherLang}
            lang={otherLang}
            data-umami-event="language-switch"
            data-umami-event-from={lang}
            data-umami-event-to={otherLang}
            aria-label={t.nav.switchAria}
            onClick={close}
            className={link}
          >
            {t.nav.switchLabel}
          </Link>
        </div>
      </nav>
    </header>
  );
}
