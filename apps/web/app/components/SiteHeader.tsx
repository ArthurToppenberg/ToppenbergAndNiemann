"use client";

import { cn } from "@app/ui/lib/utils";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";

const NAV_LINKS = [
  { href: "/what-we-bring", label: "What we bring" },
  { href: "/catalog", label: "Catalog" },
  { href: "/events", label: "Events" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 48));

  // On the homepage the header floats over the video until the page scrolls.
  const overVideo = pathname === "/" && !scrolled;

  return (
    <motion.header
      className={cn(
        "top-0 z-50 w-full transition-colors duration-300",
        pathname === "/" ? "fixed inset-x-0" : "sticky",
        overVideo
          ? "bg-gradient-to-b from-black/70 to-transparent"
          : "border-b bg-background/90 backdrop-blur",
      )}
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-8">
        <Link href="/" aria-label="Toppenberg & Niemann" className="transition-opacity hover:opacity-85">
          <Logo />
        </Link>
        <div className="flex items-center gap-5 sm:gap-7">
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "eyebrow relative py-1 transition-colors",
                  isActive ? "text-foreground" : "text-foreground/70 hover:text-foreground",
                )}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-signal"
                    layoutId="nav-underline"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    aria-hidden
                  />
                )}
              </Link>
            );
          })}
          <Link
            href="/contact"
            className="eyebrow inline-flex h-9 items-center bg-signal px-4 text-ink transition-opacity hover:opacity-90"
          >
            Get a quote
          </Link>
        </div>
      </nav>
    </motion.header>
  );
}
