import { dictionary } from "../../lib/dictionary";
import { testimonials } from "../../lib/proof";
import { PlaceholderMark } from "./PlaceholderMark";

// Short quotes from organisers. Hidden while there are none (see app/lib/proof.ts).
export function Testimonials() {
  if (testimonials.length === 0) return null;
  const t = dictionary;
  return (
    <section className="frame bg-surface py-20 sm:py-28">
      <h2 className="step-head pb-10 sm:pb-14">{t.home.testimonials.heading}</h2>
      <ul className="grid gap-6 md:grid-cols-3 lg:gap-10">
        {testimonials.map((item, i) => (
          <li key={i} className="flex flex-col gap-6 bg-surface-2 p-6 sm:p-8">
            <blockquote className="step-lead">
              <PlaceholderMark show={item.placeholder} label={t.home.placeholderLabel}>
                {item.quote}
              </PlaceholderMark>
            </blockquote>
            <p className="mt-auto font-display font-bold">
              {item.name}
              <span className="block font-medium text-muted-foreground">{item.event}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
