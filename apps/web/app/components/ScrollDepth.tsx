"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "../lib/analytics";

const marks = [25, 50, 75, 100];

// Fires scroll-depth with depth 25/50/75/100, once each per page view.
export function ScrollDepth() {
  const pathname = usePathname();

  useEffect(() => {
    const fired = new Set<number>();
    function onScroll() {
      const { scrollHeight, clientHeight } = document.documentElement;
      const max = scrollHeight - clientHeight;
      if (max <= 0) return;
      const pct = (window.scrollY / max) * 100;
      for (const mark of marks) {
        if (pct >= mark - 1 && !fired.has(mark)) {
          fired.add(mark);
          track("scroll-depth", { depth: mark });
        }
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  return null;
}
