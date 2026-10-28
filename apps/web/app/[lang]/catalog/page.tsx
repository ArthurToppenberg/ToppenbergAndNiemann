import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GearCard } from "../../components/GearCard";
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

export default async function CatalogPage({ params }: PageProps<"/[lang]/catalog">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <main className="w-full">
      <div className="mx-auto w-full max-w-6xl px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24">
        <div className="flex flex-col gap-5 pb-8">
          <h1 className="font-display text-6xl font-black uppercase leading-[0.9] sm:text-8xl">
            {t.catalogPage.heading}
          </h1>
        </div>

        <div className="flex flex-col gap-16">
          {sections.map((section) => (
            <section key={section.title.en} className="flex flex-col gap-6 border-t pt-8">
              <h2 className="font-display text-4xl font-extrabold uppercase leading-none text-signal sm:text-5xl">
                {section.title[lang]}
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {section.items.map((item) => (
                  <GearCard key={item.name.en} item={item} lang={lang} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
