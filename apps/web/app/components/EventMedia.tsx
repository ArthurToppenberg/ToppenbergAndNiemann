import Image from "next/image";
import { getDictionary } from "../lib/dictionary";
import type { EventItem } from "../lib/events";
import { posters } from "../lib/events";
import type { Lang } from "../lib/i18n";
import { ExpandableVideo } from "./ExpandableVideo";
import { PhotoMosaic } from "./PhotoMosaic";

// Events with more photos than this show a rotating 3x3 mosaic instead.
const MOSAIC_THRESHOLD = 9;

// The photos and videos of one event: a mosaic for a big set, a plain grid otherwise.
export function EventMedia({ event, name, lang, eager = false }: { event: EventItem; name: string; lang: Lang; eager?: boolean }) {
  const t = getDictionary(lang);
  const { photos, videos = [] } = event;
  return (
    <>
      {photos.length > MOSAIC_THRESHOLD && <PhotoMosaic photos={photos} alt={t.eventsPage.mosaicAlt(name)} />}
      {(photos.length <= MOSAIC_THRESHOLD || videos.length > 0) && (
        <ul className="grid gap-2 sm:grid-cols-3">
          {(photos.length <= MOSAIC_THRESHOLD ? photos : []).map((src, n) => (
            <li key={`${src}-${n}`} className="relative aspect-[4/3] overflow-hidden bg-surface-3">
              <Image
                src={src}
                alt={t.eventsPage.photoAlt(name, n + 1)}
                fill
                loading={eager || src === "/placeholder.svg" ? "eager" : "lazy"}
                className="object-cover"
                sizes="(min-width: 640px) 33vw, 100vw"
              />
            </li>
          ))}
          {videos.map((src) => (
            <li key={src} className="relative aspect-[4/3] overflow-hidden bg-surface-3">
              <ExpandableVideo src={src} poster={posters[src]} name={name} lang={lang} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
