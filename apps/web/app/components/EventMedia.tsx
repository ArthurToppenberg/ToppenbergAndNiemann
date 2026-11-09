import { getDictionary } from "../lib/dictionary";
import type { EventItem } from "../lib/events";
import { posters } from "../lib/events";
import type { Lang } from "../lib/i18n";
import { ExpandableVideo } from "./ExpandableVideo";
import { PolaroidGallery } from "./PolaroidGallery";

// The photos and videos of one event: every photo as a print, the videos in a plain grid below.
export function EventMedia({ event, name, lang, eager = false }: { event: EventItem; name: string; lang: Lang; eager?: boolean }) {
  const t = getDictionary(lang);
  const { photos, videos = [] } = event;
  return (
    <>
      {photos.length > 0 && <PolaroidGallery photos={photos} alt={(n) => t.eventsPage.photoAlt(name, n)} eager={eager} />}
      {videos.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-3">
          {videos.map((src) => (
            <li key={src} className="tn-placeholder relative aspect-[4/3] overflow-hidden">
              <ExpandableVideo src={src} poster={posters[src]} name={name} lang={lang} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
