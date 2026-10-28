"use client";

import { cn } from "@app/ui/lib/utils";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { getDictionary } from "../lib/dictionary";
import { href, resolveRoute, type Lang, type RouteKey } from "../lib/i18n";
import { Logo } from "./Logo";

const NAV_ROUTES = ["what-we-bring", "catalog", "events"] as const;

export function SiteHeader({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const otherLang: Lang = lang === "da" ? "en" : "da";
  const pathname = usePathname();
  const current: RouteKey = resolveRoute(pathname) ?? "home";
  const home = current === "home";
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 48));

  // On the homepage the header floats over the video until the page scrolls.
  const [menuOpen, setMenuOpen] = useState(false);
  const overVideo = home && !scrolled && !menuOpen;

  return (
    <motion.header
      className={cn(
        "top-0 z-50 w-full transition-colors duration-300",
        home ? "fixed inset-x-0" : "sticky",
        overVideo
          ? "bg-gradient-to-b from-black/70 to-transparent"
          : "border-b bg-background/90 backdrop-blur",
      )}
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-8">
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
          className="-mr-2 inline-flex size-10 items-center justify-center text-foreground md:hidden"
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
            "w-full flex-col items-stretch gap-1 md:flex md:w-auto md:flex-row md:items-center md:gap-7",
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
                  "eyebrow relative self-start py-3 transition-colors md:py-1",
                  isActive ? "text-foreground" : "text-foreground/70 hover:text-foreground",
                )}
              >
                {{ "what-we-bring": t.nav.whatWeBring, catalog: t.nav.catalog, events: t.nav.events }[route]}
                {isActive && (
                  <motion.span
                    className="absolute inset-x-0 bottom-1.5 md:-bottom-0.5 h-0.5 bg-signal"
                    layoutId="nav-underline"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    aria-hidden
                  />
                )}
              </Link>
            );
          })}
          <Link
            href={href(lang, "contact")}
            data-umami-event="header-get-quote"
            onClick={() => setMenuOpen(false)}
            className="eyebrow mt-2 inline-flex h-11 items-center justify-center bg-signal px-4 md:mt-0 md:h-9 text-ink transition-opacity hover:opacity-90"
          >
            {t.nav.getQuote}
          </Link>
          <Link
            href={href(otherLang, current)}
            hrefLang={otherLang}
            lang={otherLang}
            data-umami-event="language-switch"
            aria-label={t.nav.switchAria}
            onClick={() => setMenuOpen(false)}
            className="eyebrow self-start py-3 text-foreground/70 transition-colors hover:text-foreground md:py-1"
          >
            {t.nav.switchLabel}
          </Link>
        </div>
      </nav>
    </motion.header>
  );
}
