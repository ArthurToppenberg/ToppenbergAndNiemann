import { Fragment } from "react";
import { ArrowRight, Box, Lightbulb, Play, SlidersVertical } from "lucide-react";
import { buttonVariants } from "@app/ui/components/button";
import { copy } from "../lib/copy.ts";

const t = copy.sections;

/** In the order they are worked through. */
const SECTIONS = [
  { href: "/", label: t.truss, Icon: Box },
  { href: "/lys", label: t.light, Icon: Lightbulb },
  { href: "/programmering", label: t.programming, Icon: SlidersVertical },
  { href: "/performance", label: t.performance, Icon: Play },
] as const;

export type SectionHref = (typeof SECTIONS)[number]["href"];

/** The parts of tn app, in a bar along the bottom of the window. */
export function Sections({ current }: { current: SectionHref }) {
  return (
    <nav aria-label={t.label} className="flex h-12 shrink-0 items-center gap-1 border-t bg-card px-2">
      {SECTIONS.map(({ href, label, Icon }, i) => (
        <Fragment key={href}>
          {i > 0 && <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
          {/* A full page load: the browser then asks before an unsaved design is thrown away. */}
          <a href={href} title={label} aria-current={href === current ? "page" : undefined} className={buttonVariants({ size: "sm", variant: href === current ? "secondary" : "ghost" })}>
            <Icon aria-hidden />
            <span className="max-sm:sr-only">{label}</span>
          </a>
        </Fragment>
      ))}
    </nav>
  );
}
