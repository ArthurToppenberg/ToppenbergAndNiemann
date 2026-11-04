"use client";

import { cn } from "@app/ui/lib/utils";
import { useMotionValueEvent, useScroll } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getDictionary } from "../lib/dictionary";
import { eventHref, eventSlugFromPath, href, resolveRoute, type Lang, type RouteKey } from "../lib/i18n";
import { Logo } from "./Logo";

const NAV_ROUTES = ["about", "catalog", "events"] as const;

// A plain bar: the wordmark, three pages, one action. On the homepage at `lg` and up the first screen
// carries the name (the logo, enlarged) and its own navigation, so the bar waits until that band has
// scrolled out of view. The logo is therefore on screen at every scroll position. Below `lg` the home
// page is the phone version, which has no such band: the bar is an ordinary sticky bar there.
export function SiteHeader({ lang, eventSlugs }: { lang: Lang; eventSlugs: string[] }) {
  const t = getDictionary(lang);
  const otherLang: Lang = lang === "da" ? "en" : "da";
  const pathname = usePathname();
  // An event page (tnevents.dk/<slug>) belongs to "Previous events" in the nav, and the language
  // switch keeps you on the same event.
  const eventSlug = eventSlugFromPath(pathname, eventSlugs);
  const current: RouteKey = eventSlug ? "events" : (resolveRoute(pathname) ?? "home");
  const home = current === "home";
  const { scrollY } = useScroll();
  const [bandGone, setBandGone] = useState(false);
  const checkBand = () => {
    const band = document.querySelector("[data-logo-band]");
    setBandGone(band ? band.getBoundingClientRect().bottom <= 0 : true);
  };
  useMotionValueEvent(scrollY, "change", checkBand);
  useEffect(checkBand, [pathname]);
  // Rotating a phone or resizing the window changes whether the band is on screen at all.
  useEffect(() => {
    window.addEventListener("resize", checkBand);
    return () => window.removeEventListener("resize", checkBand);
  }, []);
  const [menuOpen, setMenuOpen] = useState(false);

  const hidden = home && !bandGone && !menuOpen;

  return (
    <header
      inert={hidden}
      className={cn(
        "sticky top-0 z-50 w-full bg-background transition-transform duration-300 ease-out",
        home && "lg:fixed lg:inset-x-0 lg:top-0",
        hidden && "lg:-translate-y-full",
      )}
    >
      <nav className="frame flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-3">
        <Link
          href={href(lang, "home")}
          aria-label="Toppenberg & Niemann"
          className="transition-opacity hover:opacity-85"
          onClick={() => setMenuOpen(false)}
        >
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
          {NAV_ROUTES.map((route) => {
            const isActive = current === route;
            return (
              <Link
                key={route}
                href={href(lang, route)}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  "self-start py-3 transition-colors md:py-1",
                  isActive ? "font-bold text-foreground" : "font-medium text-foreground/75 hover:text-foreground",
                )}
              >
                {{ about: t.nav.about, catalog: t.nav.catalog, events: t.nav.events }[route]}
              </Link>
            );
          })}
          <Link
            href={href(lang, "contact")}
            data-umami-event="header-get-quote"
            onClick={() => setMenuOpen(false)}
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
            onClick={() => setMenuOpen(false)}
            className="self-start py-3 font-medium text-foreground/75 transition-colors hover:text-foreground md:py-1"
          >
            {t.nav.switchLabel}
          </Link>
        </div>
      </nav>
    </header>
  );
}
