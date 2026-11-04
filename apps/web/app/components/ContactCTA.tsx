import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { contact } from "../lib/contact";
import { getDictionary } from "../lib/dictionary";
import { href, type Lang } from "../lib/i18n";

// The close inverts the page: the yellow becomes the ground, the dark becomes the ink.
export function ContactCTA({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;
  return (
    <section
      id="contact"
      className="on-signal frame flex min-h-[60svh] scroll-mt-16 lg:min-h-[90svh] flex-col justify-between gap-16 bg-signal py-12 text-ink sm:py-16"
    >
      <h2
        data-reveal
        className="max-w-[16ch] step-giant text-balance"
      >
        {t.cta.heading}
      </h2>
      <div className="grid items-end gap-10 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-5">
          <p data-reveal style={d(100)} className="step-lead">
            {t.cta.body}
          </p>
          <p data-reveal style={d(180)} className="flex flex-col gap-1 font-display font-bold">
            <a
              href={contact.emailHref}
              data-umami-event="contact-click"
              data-umami-event-method="email"
              data-umami-event-location="cta"
              className="w-fit break-all underline underline-offset-4">
              {contact.email}
            </a>
            <a
              href={contact.phoneHref}
              data-umami-event="contact-click"
              data-umami-event-method="phone"
              data-umami-event-location="cta"
              className="w-fit underline underline-offset-4">
              {contact.phone}
            </a>
          </p>
        </div>
        <div data-reveal style={d(260)} className="flex lg:col-span-3 lg:col-start-10 lg:justify-end">
          <Link
            href={href(lang, "contact")}
            data-umami-event="cta-send-message"
            className="group inline-flex h-14 w-full items-center justify-between gap-4 bg-ink px-6 font-display font-bold text-signal transition-transform active:scale-[0.98] lg:w-auto"
          >
            {t.cta.send}
            <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
