"use client";

import Link from "next/link";
import { useState } from "react";

export type RigItem = { name: string; desc?: string; anchor: string };
export type RigGroup = { name: string; summary: string; items: RigItem[] };

// Three columns of plain names at one size. Hovering (or focusing) a name shows what it is in a
// fixed place at the top right; on a phone each group ends with a sentence instead.
export function RigIndex({
  heading,
  groups,
  catalogHref,
  catalogLabel,
}: {
  heading: string;
  groups: RigGroup[];
  catalogHref: string;
  catalogLabel: string;
}) {
  const [active, setActive] = useState<RigItem | null>(null);
  return (
    <section className="frame py-[20vh]">
      <div className="grid gap-x-8 gap-y-24 lg:grid-cols-12">
        <h2 data-reveal className="step-lead font-display font-bold lg:col-span-3">
          {heading}
        </h2>
        <p
          aria-live="polite"
          className="hidden min-h-12 text-lg leading-tight lg:col-span-3 lg:col-start-10 lg:row-start-1 lg:block"
        >
          {active ? (
            <>
              <span className="font-bold">{active.name}</span>
              {active.desc && <span className="block text-foreground">{active.desc}</span>}
            </>
          ) : null}
        </p>
        {groups.map((group, g) => (
          <div
            key={group.name}
            data-reveal
            style={{ "--d": `${g * 90}ms` } as React.CSSProperties}
            className={`flex flex-col text-lg leading-tight lg:col-span-3 lg:row-start-2 ${
              ["lg:col-start-1", "lg:col-start-4", "lg:col-start-7"][g]
            }`}
          >
            <h3 className="pb-5 font-bold text-foreground">{group.name}</h3>
            <ul className="flex flex-col text-muted-foreground">
              {group.items.map((item) => (
                <li key={item.name}>
                  <Link
                    href={`${catalogHref}#${item.anchor}`}
                    onMouseEnter={() => setActive(item)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(item)}
                    onBlur={() => setActive(null)}
                    className="block py-1.5 transition-colors lg:py-[0.2rem] hover:text-foreground focus-visible:text-foreground"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-foreground lg:hidden">{group.summary}</p>
          </div>
        ))}
      </div>
      <Link
        href={catalogHref}
        className="mt-20 inline-flex h-14 items-center bg-surface-2 px-6 font-display font-bold transition-colors hover:bg-surface-3 hover:text-signal"
      >
        {catalogLabel}
      </Link>
    </section>
  );
}
