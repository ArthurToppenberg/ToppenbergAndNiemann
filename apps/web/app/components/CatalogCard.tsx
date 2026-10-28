import Image from "next/image";
import type { CatalogItem } from "../lib/catalog";
import { getDictionary } from "../lib/dictionary";
import type { Lang } from "../lib/i18n";

export function CatalogCard({
  item,
  eager = false,
  lang,
}: {
  item: CatalogItem;
  eager?: boolean;
  lang: Lang;
}) {
  const t = getDictionary(lang);
  return (
    <article className="group flex h-full flex-col border bg-card transition-colors hover:border-signal/70">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        <Image
          src={item.image}
          alt={t.catalogCard.photoAlt(item.title[lang])}
          fill
          loading={eager ? "eager" : "lazy"}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          sizes="(min-width: 768px) 50vw, 100vw"
        />
      </div>
      <div className="flex flex-1 flex-col gap-4 p-6">
        <h3 className="font-display text-4xl font-extrabold uppercase leading-none">
          {item.title[lang]}
        </h3>
        <p className="leading-relaxed text-muted-foreground">{item.description[lang]}</p>
        {item.points && (
          <ul className="text-muted-foreground list-disc pl-5 marker:text-signal">
            {item.points.map((p) => (
              <li key={p.en}>{p[lang]}</li>
            ))}
          </ul>
        )}
        {item.link && (
          <a
            href={item.link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="w-fit text-signal underline underline-offset-4"
          >
            {item.link.label[lang]}
          </a>
        )}
      </div>
    </article>
  );
}
