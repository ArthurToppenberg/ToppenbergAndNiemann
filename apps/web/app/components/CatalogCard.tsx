import Image from "next/image";
import type { CatalogItem } from "../lib/catalog";
import { LoopVideo } from "./LoopVideo";

export function CatalogCard({
  item,
  eager = false,
}: {
  item: CatalogItem;
  eager?: boolean;
}) {
  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-colors hover:border-[#f5c242]/60">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        {item.video ? (
          <LoopVideo
            name={item.video}
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <Image
            src={item.image}
            alt=""
            fill
            loading={eager ? "eager" : "lazy"}
            unoptimized
            className="object-cover"
            sizes="(min-width: 640px) 50vw, 100vw"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-lg font-bold uppercase tracking-wide">{item.title}</h3>
        <p className="text-sm text-muted-foreground">{item.description}</p>
        <ul className="mt-auto flex flex-wrap gap-2 pt-1">
          {item.points.map((p) => (
            <li
              key={p}
              className="rounded-full border px-3 py-1 text-xs text-muted-foreground"
            >
              {p}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
