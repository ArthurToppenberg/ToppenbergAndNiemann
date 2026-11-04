import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ContactCTA } from "../../components/ContactCTA";
import { GearRow } from "../../components/GearRow";
import { catalog } from "../../lib/catalog";
import { getDictionary } from "../../lib/dictionary";
import { sections } from "../../lib/gear";
import { isLang } from "../../lib/i18n";
import { pageMetadata } from "../../lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/catalog">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { catalogPage } = getDictionary(lang);
  return pageMetadata(lang, "catalog", { title: catalogPage.title, description: catalogPage.description });
}

const [configurations, lights, truss, sound] = sections;

// What the client gets, in plain words. The DJ is a person, not equipment, so is not here.
// The ids double as anchors the homepage links to.
const included = ["stage", "lighting", "sound"].map((slug) => catalog.find((c) => c.slug === slug)!);

// The complete inventory, for anyone who wants every piece, tucked away at the bottom.
const inventory = [
  { id: "lighting-list", title: lights.title, items: lights.items },
  { id: "stage-list", title: truss.title, items: truss.items },
  { id: "sound-list", title: sound.title, items: sound.items },
];

export default async function CatalogPage({ params }: PageProps<"/[lang]/catalog">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <main className="w-full">
      <section className="frame pb-12 pt-12 sm:pb-16 sm:pt-16">
        <h1 data-reveal className="step-giant">
          {t.catalogPage.heading}
        </h1>
        <p data-reveal style={{ "--d": "100ms" } as React.CSSProperties} className="step-lead max-w-[28ch] pt-6">
          {t.catalogPage.lead}
        </p>
      </section>

      <section id="configurations" className="frame scroll-mt-16 bg-surface py-14 sm:py-20">
        <h2 data-reveal className="step-head">
          {configurations.title[lang]}
        </h2>
        <div className="flex flex-col gap-2 pt-10 sm:pt-12">
          {configurations.items.map((gear) => (
            <GearRow key={gear.name.en} item={gear} lang={lang} collapseSpecs />
          ))}
        </div>
      </section>

      <section className="frame py-14 sm:py-20">
        <h2 data-reveal className="step-head">
          {t.catalogPage.includedHeading}
        </h2>
        <div className="grid gap-2 pt-10 sm:grid-cols-3 sm:pt-12">
          {included.map((service, i) => (
            <article
              key={service.slug}
              id={service.slug}
              data-reveal
              style={{ "--d": `${i * 80}ms` } as React.CSSProperties}
              className="flex scroll-mt-16 flex-col bg-surface-2"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface">
                <Image
                  src={service.image}
                  alt={t.catalogCard.photoAlt(service.title[lang])}
                  fill
                  className="object-cover"
                  sizes="(min-width: 640px) 33vw, 100vw"
                />
              </div>
              <div className="flex flex-col gap-2 p-4">
                <h3 className="font-display text-xl font-bold leading-tight">{service.title[lang]}</h3>
                <p>{service.description[lang]}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="frame bg-surface py-14 sm:py-20">
        <details className="group">
          <summary className="flex h-14 cursor-pointer list-none items-center justify-between gap-4 bg-surface-2 px-4 font-display font-bold transition-colors hover:bg-surface-3 hover:text-signal [&::-webkit-details-marker]:hidden">
            {t.catalogPage.fullList}
            <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="flex flex-col gap-10 pt-10">
            {inventory.map((group) => (
              <div key={group.id} id={group.id} className="flex flex-col gap-2">
                <h3 className="step-lead pb-2">{group.title[lang]}</h3>
                {group.items.map((gear, i) => (
                  <GearRow key={`${gear.name.en}-${i}`} item={gear} lang={lang} />
                ))}
              </div>
            ))}
          </div>
        </details>
      </section>

      <ContactCTA lang={lang} />
    </main>
  );
}
