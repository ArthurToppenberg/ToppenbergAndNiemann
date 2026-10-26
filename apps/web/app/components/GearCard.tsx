"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Info, X } from "lucide-react";
import type { GearItem } from "../lib/gear";
import type { StageModel } from "../lib/stage-model";
import { StageDiagram } from "./StageDiagram";

function Specs({ specs }: { specs: NonNullable<GearItem["specs"]> }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
      {specs.map(({ label, value }, i) => (
        <div key={`${label}-${i}`} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function StageExplorer({ model, name, onClose }: { model: StageModel; name: string; onClose: () => void }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const activeId = hovered ?? selected;
  const active = model.parts.find((p) => p.id === activeId);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <h3 className="font-display text-3xl font-extrabold uppercase leading-none">{name}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="shrink-0 border p-2 transition-colors hover:border-signal hover:text-signal"
        >
          <X className="size-5" />
        </button>
      </div>
      <div className="aspect-[16/10] w-full overflow-hidden border">
        <StageDiagram
          model={model}
          active={activeId}
          onHover={setHovered}
          onSelect={(id) => setSelected((cur) => (cur === id ? null : id))}
        />
      </div>
      <div className="min-h-14 border-l-2 border-signal pl-4" aria-live="polite">
        {active ? (
          <>
            <p className="text-lg">{active.name}</p>
            <p className="text-muted-foreground">{active.detail}</p>
          </>
        ) : (
          <p className="text-muted-foreground">
            Hover or tap a segment to see what it is.
          </p>
        )}
      </div>
    </div>
  );
}

export function GearCard({ item }: { item: GearItem }) {
  const { name, src, quantity, capacity, specs, model } = item;
  const [infoOpen, setInfoOpen] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const openExplorer = () => {
    setExplorerOpen(true);
    dialogRef.current?.showModal();
  };

  return (
    <figure className="flex flex-col gap-3">
      <div className="relative aspect-[16/10] w-full overflow-hidden border bg-muted">
        {model ? (
          <button
            type="button"
            onClick={openExplorer}
            aria-label={`Explore ${name}`}
            className="group absolute inset-0 block cursor-pointer text-left"
          >
            <StageDiagram model={model} />
            <span className="absolute bottom-0 right-0 bg-background/85 px-3 py-1.5 text-sm uppercase tracking-widest text-signal transition-colors group-hover:bg-signal group-hover:text-ink">
              Click to explore
            </span>
          </button>
        ) : (
          src && (
            <Image
              src={src}
              alt={name}
              fill
              unoptimized
              className="object-cover"
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            />
          )
        )}

        {quantity !== undefined && (
          <span className="pointer-events-none absolute bottom-0 right-0 bg-background/85 px-4 py-2 font-display text-5xl font-black leading-none text-signal">
            {quantity}×
          </span>
        )}

        {specs && (
          <>
            <button
              type="button"
              onClick={() => setInfoOpen((o) => !o)}
              aria-expanded={infoOpen}
              aria-label={`${infoOpen ? "Hide" : "Show"} details for ${name}`}
              className="absolute right-2 top-2 z-10 bg-background/85 p-1.5 text-muted-foreground transition-colors hover:text-signal"
            >
              {infoOpen ? <X className="size-5" /> : <Info className="size-5" />}
            </button>
            {infoOpen && (
              <div className="absolute inset-0 z-[5] overflow-auto bg-background/95 p-4 pr-12">
                <Specs specs={specs} />
              </div>
            )}
          </>
        )}
      </div>
      <figcaption className="text-lg">{name}</figcaption>
      {capacity && (
        <p className="-mt-2 text-sm uppercase tracking-widest text-muted-foreground">
          Supports {capacity}
        </p>
      )}

      {model && (
        <dialog
          ref={dialogRef}
          onClose={() => setExplorerOpen(false)}
          onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
          className="m-auto w-[min(96vw,64rem)] max-w-none border bg-card p-0 text-foreground backdrop:bg-black/75"
        >
          {explorerOpen && (
            <div className="p-5">
              <StageExplorer model={model} name={name} onClose={() => dialogRef.current?.close()} />
            </div>
          )}
        </dialog>
      )}
    </figure>
  );
}
