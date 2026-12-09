import { StageDiagram } from "../../lib/stage/2d";
import { Stage3D } from "../../lib/stage/3d";
import { Check, Rotate3d } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { dictionary } from "../../lib/dictionary";
import { coverOf, eventBySlug } from "../../lib/events";
import { sections } from "../../lib/gear";
import { eventHref, paths } from "../../lib/routes";
import { packages } from "../../lib/packages";
import { showPlaceholders } from "../../lib/dev";
import { priceNote } from "../../lib/proof";
import { PlaceholderMark } from "./PlaceholderMark";

// The packages we deliver, side by side: what each costs, who it is for and exactly what is in it.
// The full inventory sits underneath, collapsed, for anyone who wants the model names and specs.
export function Packages() {
  const t = dictionary;
  const p = t.home.packages;
  // Lights, truss and sound; the stages are the packages themselves.
  const inventory = sections.slice(1);
  return (
    <section id="pakker" className="frame scroll-mt-16 bg-surface py-20 sm:py-28">
      <h2 className="step-head pb-6">{p.heading}</h2>
      <div className="pb-10 sm:pb-14">
        {priceNote && (
          <p className="text-muted-foreground">
            <PlaceholderMark show={priceNote.placeholder} label={t.home.placeholderLabel}>
              {priceNote.text}
            </PlaceholderMark>
          </p>
        )}
      </div>
      <ul className="grid gap-6 md:grid-cols-2 lg:gap-10">
        {packages.map((pkg) => (
          <li key={pkg.slug} className="flex flex-col gap-8 bg-surface-2 p-6 sm:p-10">
            <div className="tn-placeholder relative -mx-6 -mt-6 aspect-[16/9] overflow-hidden sm:-mx-10 sm:-mt-10">
              {pkg.stage && pkg.image === "/placeholder.svg" ? (
                <Stage3D
                  parts={pkg.stage.parts}
                  width={pkg.stage.width}
                  height={pkg.stage.height}
                  demo={{
                    label: p.demo,
                    className:
                      "h-10 bg-signal px-4 font-display font-bold text-ink transition-transform active:scale-[0.98] disabled:opacity-60",
                    attrs: { "data-umami-event": "package-demo-click", "data-umami-event-name": pkg.slug },
                  }}
                  toggle={{
                    label: p.view,
                    label2d: p.view2d,
                    label3d: p.view3d,
                    className:
                      "h-10 min-w-12 bg-surface-3 px-3 font-display font-bold text-foreground transition-colors hover:text-signal",
                    activeClassName: "bg-signal text-ink hover:text-ink",
                    attrs: { "data-umami-event": "package-view-toggle", "data-umami-event-name": pkg.slug },
                  }}
                  hint={
                    <Rotate3d
                      role="img"
                      aria-label={p.dragToTurn}
                      className="pointer-events-none absolute bottom-3 left-4 size-5 text-muted-foreground"
                    />
                  }
                >
                  <StageDiagram model={pkg.stage} id={`stage-${pkg.slug}`} />
                </Stage3D>
              ) : (
                <Image src={pkg.image} alt={pkg.name} fill className="object-cover" sizes="(min-width: 768px) 50vw, 100vw" />
              )}
            </div>
            <div className="flex flex-col gap-3">
              <h3 className="font-display text-2xl font-bold leading-tight">{pkg.name}</h3>
              <p className="font-display text-lg font-bold text-signal">{pkg.price}</p>
              <p className="text-muted-foreground">{pkg.guests}</p>
            </div>
            <div className="flex flex-col gap-4">
              <h4 className="font-display font-bold">{p.includes}</h4>
              <ul className="flex flex-col gap-3">
                {pkg.includes.map((item) => (
                  <li key={item.label} className="grid grid-cols-[1.5rem_minmax(0,1fr)] items-baseline gap-x-2">
                    <Check className="size-4 translate-y-0.5 text-signal" aria-hidden />
                    <span>
                      {item.label}
                      {item.detail && <span className="text-muted-foreground">: {item.detail}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            {pkg.specs.length > 0 && (
              <div className="flex flex-col gap-4">
                <h4 className="font-display font-bold">{p.specs}</h4>
                <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-4 gap-y-2">
                  {pkg.specs.map((spec) => (
                    <div key={spec.label} className="contents">
                      <dt className="text-muted-foreground">{spec.label}</dt>
                      <dd className={spec.placeholder ? "text-signal" : undefined}>{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            {(pkg.events.length > 0 || showPlaceholders) && (
              <div className="flex flex-col gap-4">
                <h4 className="font-display font-bold">{p.usedAt}</h4>
                {pkg.events.length === 0 ? (
                  <PlaceholderMark show label={t.home.placeholderLabel}>
                    {p.usedAtPlaceholder}
                  </PlaceholderMark>
                ) : (
                  <ul className="grid grid-cols-2 gap-4">
                    {pkg.events.map((slug) => {
                      const event = eventBySlug(slug)!;
                      return (
                        <li key={slug}>
                          <Link
                            href={eventHref(slug)}
                            data-umami-event="package-event-click"
                            data-umami-event-name={pkg.slug}
                            className="group block"
                          >
                            <span className="tn-placeholder relative block aspect-[4/3] overflow-hidden">
                              <Image src={coverOf(event)} alt="" fill className="object-cover" sizes="(min-width: 768px) 20vw, 45vw" />
                            </span>
                            <span className="block pt-2 text-base underline-offset-4 group-hover:underline">{event.name}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
            <Link
              href={`${paths.contact}?package=${pkg.slug}`}
              data-umami-event="package-quote-click"
              data-umami-event-name={pkg.slug}
              className="mt-auto inline-flex h-14 items-center justify-center bg-signal px-6 text-center font-display font-bold text-ink transition-transform active:scale-[0.98]"
            >
              {p.request(pkg.name)}
            </Link>
          </li>
        ))}
      </ul>

      <details className="group mt-10 bg-surface-2 sm:mt-14">
        <summary className="flex min-h-16 cursor-pointer items-center px-6 sm:px-10 font-display font-bold marker:content-none hover:text-signal">
          {p.technical}
        </summary>
        <div className="grid gap-10 px-6 pb-10 pt-4 sm:grid-cols-3 sm:px-10">
          {inventory.map((section) => (
            <div key={section.title} className="flex flex-col gap-3">
              <h3 className="font-display font-bold">{section.title}</h3>
              <ul className="flex flex-col gap-3">
                {section.items.map((item) => {
                  const spec = item.specs?.[0];
                  return (
                    <li key={item.name} className="flex flex-col">
                      <span>
                        {item.name}
                        {item.quantity !== undefined && (
                          <span className="text-muted-foreground"> · {p.quantity(item.quantity)}</span>
                        )}
                      </span>
                      {spec && (
                        <span className="text-base text-muted-foreground">
                          {spec.label}: {spec.value}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}
