import { Fragment } from "react";
import { ArrowRight, Box, Settings, Play, SlidersVertical } from "lucide-react";
import { Button } from "@app/ui/components/button";
import { copy } from "../lib/copy.ts";
import { SECTION_SLUGS, sectionPath, type SectionSlug } from "../lib/sections.ts";
import { Heartbeat } from "./Heartbeat";

const t = copy.sections;

const SHOWN = {
  "": { label: t.stage, Icon: Box },
  konfiguration: { label: t.configuration, Icon: Settings },
  programmering: { label: t.programming, Icon: SlidersVertical },
  performance: { label: t.performance, Icon: Play },
} satisfies Record<SectionSlug, object>;

/** The parts of a universe, in a bar along the bottom of the window. */
export function Sections({ universeId, current }: { universeId: number; current: SectionSlug }) {
  return (
    <nav aria-label={t.label} className="flex h-12 shrink-0 items-center gap-1 border-t bg-card px-2">
      {SECTION_SLUGS.map((slug, i) => {
        const { label, Icon } = SHOWN[slug];
        return (
          <Fragment key={slug}>
            {i > 0 && <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
            <Button
              size="sm"
              variant={slug === current ? "secondary" : "ghost"}
              title={label}
              aria-current={slug === current ? "page" : undefined}
              // Only the address changes, which Next picks up: nothing is fetched.
              onClick={() => slug !== current && window.history.pushState(null, "", sectionPath(universeId, slug))}
            >
              <Icon aria-hidden />
              <span className="max-sm:sr-only">{label}</span>
            </Button>
          </Fragment>
        );
      })}
      <Heartbeat />
    </nav>
  );
}
