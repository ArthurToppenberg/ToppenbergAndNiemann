import { ArrowUpRight } from "lucide-react";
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
    <div className="group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-foreground/20">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        <Image
          src={item.image}
          alt=""
          fill
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          unoptimized
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          sizes="(min-width: 640px) 50vw, 100vw"
        />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">{item.title}</span>
          <ArrowUpRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
        <p className="text-sm text-muted-foreground">{item.description}</p>
        <p className="mt-auto text-xs text-muted-foreground/80">{item.priceFrom}</p>
      </div>
    </div>
  );
}
