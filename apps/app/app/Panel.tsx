"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import { Logo } from "@app/ui/components/logo";

/** Stands in for a panel that is still being built or fetched. */
function Loading() {
  return (
    <div className="flex size-full items-center justify-center">
      <Logo />
    </div>
  );
}

/** The content of one dock panel. The panel itself is on screen at once, with the logo in it, and the
 * content is built after that has been painted: a heavy panel never holds back the rest of the page. */
export function Panel({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // The frame callback runs before the paint, so the timeout is what lets the logo be drawn first.
    let timeout: ReturnType<typeof setTimeout>;
    const frame = requestAnimationFrame(() => {
      timeout = setTimeout(() => setReady(true), 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
    };
  }, []);
  return ready ? <Suspense fallback={<Loading />}>{children}</Suspense> : <Loading />;
}
