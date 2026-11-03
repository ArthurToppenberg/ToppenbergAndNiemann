import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactCTA } from "../components/ContactCTA";
import { GalleryPrints } from "../components/home/GalleryPrints";
import { Hero } from "../components/home/Hero";
import { HowItWorks } from "../components/home/HowItWorks";
import { Intro } from "../components/home/Intro";
import { Marquee } from "../components/home/Marquee";
import { RigIndex, type RigGroup, type RigItem } from "../components/home/RigIndex";
import { getDictionary } from "../lib/dictionary";
import { sections, type GearItem } from "../lib/gear";
import { href, isLang, type Lang } from "../lib/i18n";
import { pageMetadata } from "../lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { home } = getDictionary(lang);
  return pageMetadata(lang, "home", {
    title: home.siteTitle,
    description: home.siteDescription,
    absoluteTitle: true,
  });
}

// What a name in the rig index says about itself: who it holds, or how many we have.
const describe = (item: GearItem, lang: Lang, inStock: (n: number) => string): RigItem => {
  const parts: string[] = [];
  if (item.capacity) parts.push(item.capacity[lang]);
  if (item.quantity !== undefined) parts.push(inStock(item.quantity));
  const first = item.specs?.[0];
  if (!item.capacity && first) parts.push(`${first.label[lang]}: ${first.value[lang]}`);
  return { name: item.name[lang], desc: parts.join(" · ") || undefined };
};

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const { rig } = t.home;

  // Configurations and truss make the stage; lights stay lights; speakers and the DJ are sound.
  const [configurations, lights, truss, sound] = sections;
  const of = (items: GearItem[]) => items.map((i) => describe(i, lang, rig.quantity));
  const groups: RigGroup[] = [
    { ...rig.groups[0], items: of([...configurations.items, ...truss.items]) },
    { ...rig.groups[1], items: of(lights.items) },
    { ...rig.groups[2], items: of(sound.items) },
  ];

  return (
    <main className="w-full">
      <Hero lang={lang} />
      <Intro lang={lang} />
      <Marquee words={t.home.marquee} />
      <RigIndex
        heading={rig.heading}
        groups={groups}
        catalogHref={href(lang, "catalog")}
        catalogLabel={rig.allGear}
      />
      <HowItWorks lang={lang} />
      <GalleryPrints lang={lang} />
      <ContactCTA lang={lang} />
    </main>
  );
}
