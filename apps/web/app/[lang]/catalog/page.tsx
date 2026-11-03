import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ContactCTA } from "../../components/ContactCTA";
import { GearRow } from "../../components/GearRow";
import { catalog, type CatalogItem } from "../../lib/catalog";
import { getDictionary } from "../../lib/dictionary";
import { sections, type GearItem } from "../../lib/gear";
import { isLang, type L } from "../../lib/i18n";
import { pageMetadata } from "../../lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/catalog">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { catalogPage } = getDictionary(lang);
  return pageMetadata(lang, "catalog", { title: catalogPage.title, description: catalogPage.description });
}

const [configurations, lights, truss, sound] = sections;

// Which pieces of gear belong to which service. The DJ is a person, not equipment, so is not here.
const gearFor: Record<string, GearItem[]> = {
  lighting: lights.items,
  stage: truss.items,
  sound: sound.items,
};

type Block = { id: string; title: L; service?: CatalogItem; items: GearItem[] };

// The stage configurations come first, then one block per piece of equipment.
const blocks: Block[] = [
  { id: "configurations", title: configurations.title, items: configurations.items },
  ...catalog
    .filter((service) => service.slug in gearFor)
    .map((service): Block => ({ id: service.slug, title: service.title, service, items: gearFor[service.slug] })),
];

export default async function CatalogPage({ params }: PageProps<"/[lang]/catalog">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <main className="w-full">
      <section className="frame pb-16 pt-12 sm:pb-20 sm:pt-16">
        <h1 data-reveal className="step-giant">
          {t.catalogPage.heading}
        </h1>
        <p data-reveal style={{ "--d": "100ms" } as React.CSSProperties} className="step-lead max-w-[28ch] pt-6">
          {t.catalogPage.lead}
        </p>
        <nav aria-label={t.catalogPage.heading} className="grid grid-cols-2 gap-2 pt-12 sm:grid-cols-3 lg:grid-cols-5">
          {blocks.map((block, i) => (
            <a
              key={block.id}
              href={`#${block.id}`}
              data-reveal
              style={{ "--d": `${160 + i * 60}ms` } as React.CSSProperties}
              className="flex h-20 items-start justify-between gap-3 bg-surface-2 p-4 font-display font-bold transition-colors hover:bg-surface-3 hover:text-signal"
            >
              {block.title[lang]}
              {block.items.length > 0 && <span className="text-muted-foreground">{block.items.length}</span>}
            </a>
          ))}
        </nav>
      </section>

      {blocks.map((block, index) => {
        const { service } = block;
        return (
          <section
            key={block.id}
            id={block.id}
            className={`frame scroll-mt-16 py-14 sm:py-20 ${index % 2 === 0 ? "bg-surface" : ""}`}
          >
            <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-x-8">
              <h2 data-reveal className="step-head lg:col-span-4">
                {block.title[lang]}
              </h2>
              {service && (
                <>
                  <div
                    data-reveal
                    style={{ "--d": "100ms" } as React.CSSProperties}
                    className="flex flex-col gap-4 lg:col-span-4"
                  >
                    <p>{service.description[lang]}</p>
                    {service.points && (
                      <ul className="list-disc pl-5 marker:text-signal">
                        {service.points.map((p) => (
                          <li key={p.en}>{p[lang]}</li>
                        ))}
                      </ul>
                    )}
                    {service.link && (
                      <a
                        href={service.link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-fit font-display font-bold underline underline-offset-4 hover:text-signal"
                      >
                        {service.link.label[lang]}
                      </a>
                    )}
                  </div>
                  <div
                    data-reveal
                    style={{ "--d": "180ms" } as React.CSSProperties}
                    className="relative aspect-[16/10] w-full overflow-hidden bg-surface-2 lg:col-span-4"
                  >
                    <Image
                      src={service.image}
                      alt={t.catalogCard.photoAlt(service.title[lang])}
                      fill
                      loading={index < 2 ? "eager" : "lazy"}
                      className="object-cover"
                      sizes="(min-width: 1024px) 30vw, 100vw"
                    />
                  </div>
                </>
              )}
            </div>

            {block.items.length > 0 && (
              <div className="flex flex-col gap-2 pt-10 sm:pt-12">
                {block.items.map((gear) => (
                  <GearRow key={gear.name.en} item={gear} lang={lang} />
                ))}
              </div>
            )}
          </section>
        );
      })}
      <ContactCTA lang={lang} />
    </main>
  );
}
