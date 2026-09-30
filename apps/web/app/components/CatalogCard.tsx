import Image from "next/image";
import type { CatalogItem } from "../lib/catalog";

export function CatalogCard({
  item,
  eager = false,
}: {
  item: CatalogItem;
  eager?: boolean;
}) {
  return (
    <article className="group flex h-full flex-col border bg-card transition-colors hover:border-signal/70">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        <Image
          src={item.image}
          alt={`Photo placeholder for ${item.title.toLowerCase()}`}
          fill
          loading={eager ? "eager" : "lazy"}
          unoptimized
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          sizes="(min-width: 768px) 50vw, 100vw"
        />
      </div>
      <div className="flex flex-1 flex-col gap-4 p-6">
        <h3 className="font-display text-4xl font-extrabold uppercase leading-none">
          {item.title}
        </h3>
        <p className="leading-relaxed text-muted-foreground">{item.description}</p>
        <ul className="mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t pt-4">
          {item.points.map((p) => (
            <li key={p} className="eyebrow text-foreground/80">
              {p}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
