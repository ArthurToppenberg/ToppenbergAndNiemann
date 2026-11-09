import { getDictionary } from "../../lib/dictionary";
import type { Lang } from "../../lib/i18n";
import { faq } from "../../lib/proof";
import { PlaceholderMark } from "./PlaceholderMark";

// Questions and answers, each folded away until opened. Hidden while there are none (see app/lib/proof.ts).
export function Faq({ lang }: { lang: Lang }) {
  if (faq.length === 0) return null;
  const t = getDictionary(lang);
  return (
    <section className="frame bg-surface py-20 sm:py-28">
      <h2 className="step-head pb-10 sm:pb-14">{t.home.faq.heading}</h2>
      <div className="flex max-w-3xl flex-col gap-4">
        {faq.map((item, i) => (
          <details key={i} className="bg-surface-2">
            <summary className="flex min-h-16 cursor-pointer items-center px-6 py-3 font-display text-lg font-bold marker:content-none hover:text-signal sm:px-8">
              <PlaceholderMark show={item.placeholder} label={t.home.placeholderLabel}>
                {item.q[lang]}
              </PlaceholderMark>
            </summary>
            <p className="px-6 pb-6 sm:px-8">{item.a[lang]}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
