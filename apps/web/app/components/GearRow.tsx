"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronDown, X } from "lucide-react";
import type { GearItem } from "../lib/gear";
import type { StageModel } from "../lib/stage-model";
import { getDictionary } from "../lib/dictionary";
import type { Lang } from "../lib/i18n";
import { StageDiagram } from "./StageDiagram";

function Specs({ specs, lang }: { specs: NonNullable<GearItem["specs"]>; lang: Lang }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-base">
      {specs.map(({ label, value }, i) => (
        <div key={`${label.en}-${i}`} className="contents">
          <dt className="text-muted-foreground">{label[lang]}</dt>
          <dd>{value[lang]}</dd>
        </div>
      ))}
    </dl>
  );
}

function StageExplorer({ model, name, lang, onClose }: { model: StageModel; name: string; lang: Lang; onClose: () => void }) {
  const t = getDictionary(lang).gear;
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const activeId = hovered ?? selected;
  const active = model.parts.find((p) => p.id === activeId);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <h3 className="step-lead font-display font-bold">{name}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="grid size-11 shrink-0 place-items-center bg-surface-3 transition-colors hover:bg-signal hover:text-ink"
        >
          <X className="size-5" />
        </button>
      </div>
      <div className="aspect-[16/10] w-full overflow-hidden bg-surface">
        <StageDiagram
          model={model}
          lang={lang}
          active={activeId}
          onHover={setHovered}
          onSelect={(id) => setSelected((cur) => (cur === id ? null : id))}
        />
      </div>
      <div className="min-h-20 bg-surface-3 p-4" aria-live="polite">
        {active ? (
          <>
            <p className="text-lg">{active.name[lang]}</p>
            <p className="text-muted-foreground">{active.detail[lang]}</p>
          </>
        ) : (
          <p className="text-muted-foreground">
            {t.hoverHint}
          </p>
        )}
      </div>
    </div>
  );
}

// One piece of gear as one row: a small picture, its name and how many we have, and its specs
// beside it, so a whole section can be read at a glance.
// With `collapseSpecs`, the specs sit behind a "Technical details" toggle so the card reads simply.
export function GearRow({ item, lang, collapseSpecs = false }: { item: GearItem; lang: Lang; collapseSpecs?: boolean }) {
  const t = getDictionary(lang).gear;
  const { src, quantity, capacity, price, priceIncludesCrew, specs, model } = item;
  const name = item.name[lang];
  const [explorerOpen, setExplorerOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const openExplorer = () => {
    setExplorerOpen(true);
    dialogRef.current?.showModal();
  };

  return (
    <article className="grid grid-cols-[7rem_minmax(0,1fr)] items-start gap-x-4 gap-y-4 bg-surface-2 p-3 sm:grid-cols-[10rem_minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-x-8 lg:p-4">
      <div
        className={`relative w-full overflow-hidden bg-surface ${
          model ? "col-span-2 aspect-[16/10] sm:max-h-[26rem] lg:col-span-1 lg:aspect-[4/3] lg:max-h-none" : "aspect-[4/3]"
        }`}
      >
        {model ? (
          <button
            type="button"
            onClick={openExplorer}
            data-umami-event="gear-explorer-open"
            data-umami-event-name={name}
            aria-label={t.explore(name)}
            className="group absolute inset-0 block cursor-pointer text-left"
          >
            <StageDiagram model={model} lang={lang} />
            <span className="absolute inset-x-0 bottom-0 bg-ink/85 px-2 py-1 text-center font-display text-base font-bold text-signal transition-colors group-hover:bg-signal group-hover:text-ink">
              {t.clickToExplore}
            </span>
          </button>
        ) : (
          src && <Image src={src} alt={name} fill className="object-cover" sizes="(min-width: 1024px) 13rem, 10rem" />
        )}
      </div>

      <div className={`flex min-w-0 flex-col gap-1 ${model ? "col-span-2 lg:col-span-1" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-bold leading-tight">{name}</h3>
          {quantity !== undefined && (
            <span className="shrink-0 font-display text-lg font-bold leading-tight text-signal">{quantity}×</span>
          )}
        </div>
        {capacity && <p className="text-muted-foreground">{t.supports(capacity[lang])}</p>}
        {price && (
          <p className="mt-2 font-display text-lg font-bold leading-tight text-signal">{price[lang]}</p>
        )}
        {price && priceIncludesCrew && <p className="text-muted-foreground">{t.priceIncludes}</p>}
        {model && <p className="text-muted-foreground">{t.soundIncluded}</p>}
      </div>

      {specs && (
        <div className="col-span-2 lg:col-span-1">
          {collapseSpecs ? (
            <details className="group">
              <summary className="flex h-12 cursor-pointer list-none items-center justify-between gap-4 bg-surface-3 px-4 font-display font-bold transition-colors hover:text-signal [&::-webkit-details-marker]:hidden">
                {t.technical}
                <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <div className="pt-4">
                <Specs specs={specs} lang={lang} />
              </div>
            </details>
          ) : (
            <Specs specs={specs} lang={lang} />
          )}
        </div>
      )}

      {model && (
        <dialog
          ref={dialogRef}
          onClose={() => setExplorerOpen(false)}
          onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
          className="m-auto w-[min(96vw,64rem)] max-w-none bg-surface-2 p-0 text-foreground backdrop:bg-black/75"
        >
          {explorerOpen && (
            <div className="p-5">
              <StageExplorer model={model} name={name} lang={lang} onClose={() => dialogRef.current?.close()} />
            </div>
          )}
        </dialog>
      )}
    </article>
  );
}
