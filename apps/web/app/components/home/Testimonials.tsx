import { dictionary } from "../../lib/dictionary";
import { testimonials } from "../../lib/proof";
import { PlaceholderMark } from "./PlaceholderMark";

// Short quotes from organisers. Hidden while there are none (see app/lib/proof.ts). A long quote shows
// one sentence large (`highlight`) and keeps the full text folded away.
export function Testimonials() {
  if (testimonials.length === 0) return null;
  const t = dictionary;
  return (
    <section id="udtalelser" className="frame scroll-mt-16 bg-surface py-20 sm:py-28">
      <h2 className="step-head pb-10 sm:pb-14">{t.home.testimonials.heading}</h2>
      <ul
        className={
          testimonials.length === 1
            ? "grid max-w-4xl gap-6"
            : "grid gap-6 md:grid-cols-3 lg:gap-10"
        }
      >
        {testimonials.map((item, i) => (
          <li key={i} className="flex flex-col gap-6 border-l-4 border-signal bg-surface-2 p-6 sm:p-10">
            <blockquote className="flex flex-col gap-5">
              <p className="font-display text-2xl font-bold leading-snug tracking-tight text-balance sm:text-3xl">
                <PlaceholderMark show={item.placeholder} label={t.home.placeholderLabel}>
                  {item.highlight ? `“${item.highlight}”` : item.quote}
                </PlaceholderMark>
              </p>
              {item.highlight && (
                <details className="group">
                  <summary className="cursor-pointer font-display text-base font-bold text-signal marker:content-none hover:underline">
                    <span className="group-open:hidden">{t.home.testimonials.more}</span>
                    <span className="hidden group-open:inline">{t.home.testimonials.less}</span>
                  </summary>
                  <p className="step-small mt-4 max-w-prose text-muted-foreground">{item.quote}</p>
                </details>
              )}
            </blockquote>
            <p className="mt-auto font-display font-bold">
              {item.name}
              {item.event && <span className="block font-medium text-muted-foreground">{item.event}</span>}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
