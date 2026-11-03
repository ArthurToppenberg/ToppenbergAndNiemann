"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Marks every [data-reveal] element .is-in once it has entered the screen. The hiding itself is
// CSS (`.js [data-reveal]`), and `.js` is set by a head script, so with scripts off nothing is hidden.
export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    els.forEach((el) => io.observe(el));
    // Safety net: whatever is still hidden after a while is shown.
    const t = setTimeout(() => els.forEach((el) => el.classList.add("is-in")), 6000);
    return () => {
      io.disconnect();
      clearTimeout(t);
    };
  }, [pathname]);

  return null;
}
