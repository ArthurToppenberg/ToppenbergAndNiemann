"use client";

import { cn } from "@app/ui/lib/utils";
import Link from "next/link";
import { useState } from "react";
import { dictionary } from "../lib/dictionary";
import { paths } from "../lib/routes";
import { Logo } from "@app/ui/components/logo";

// An ordinary sticky bar: the logo, links to the main sections of the home page (from other pages
// they go there), the DJ page and one action. On the dev server it also links every
// admin page (`adminPages` is empty in production builds).
export function SiteHeader({ adminPages = [] }: { adminPages?: { href: string; label: string }[] }) {
  const t = dictionary;
  const home = paths.home;
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);
  const link = "self-start whitespace-nowrap py-3 font-medium text-foreground/75 transition-colors hover:text-foreground lg:py-1";

  return (
    <header className="sticky top-0 z-50 w-full bg-background">
      <nav className="frame flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
        <Link href={home} aria-label="Toppenberg & Niemann" className="transition-opacity hover:opacity-85" onClick={close}>
          <Logo />
        </Link>
        <button
          type="button"
          className="-mr-2 inline-flex size-11 items-center justify-center text-foreground lg:hidden"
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
            "w-full flex-col items-stretch gap-1 pb-3 font-display text-base lg:flex lg:w-auto lg:flex-row lg:items-center lg:gap-4 lg:pb-0 xl:gap-8",
            menuOpen ? "flex" : "hidden",
          )}
        >
          <Link href={`${home}#pakker`} onClick={close} className={link}>
            {t.nav.packages}
          </Link>
          <Link href={`${home}#events`} onClick={close} className={link}>
            {t.nav.events}
          </Link>
          <Link href={`${home}#bag-scenen`} onClick={close} className={link}>
            {t.home.behindTheScenes.heading}
          </Link>
          <Link href={`${home}#udtalelser`} onClick={close} className={link}>
            {t.home.testimonials.heading}
          </Link>
          <Link href={paths.dj} onClick={close} className={link}>
            {t.nav.dj}
          </Link>
          {adminPages.map((page) => (
            <Link key={page.href} href={page.href} onClick={close} className={cn(link, "font-mono text-sm text-signal/80 hover:text-signal")}>
              admin/{page.label}
            </Link>
          ))}
          <Link
            href={paths.contact}
            data-umami-event="header-get-quote"
            onClick={close}
            className="mt-2 inline-flex h-12 whitespace-nowrap items-center justify-center bg-signal px-5 font-bold text-ink transition-transform active:scale-[0.97] lg:mt-0 lg:h-10"
          >
            {t.nav.getQuote}
          </Link>
        </div>
      </nav>
    </header>
  );
}
