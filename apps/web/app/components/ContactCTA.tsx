import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { contact } from "../lib/contact";
import { getDictionary } from "../lib/dictionary";
import { href, type Lang } from "../lib/i18n";

// The close of the home page and of every event page: how to get a quote, in one compact block.
export function ContactCTA({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  return (
    <section id="kontakt" className="on-signal frame scroll-mt-16 bg-signal py-16 text-ink sm:py-24">
      <div className="grid items-end gap-10 lg:grid-cols-12 lg:gap-x-8">
        <div className="flex flex-col gap-6 lg:col-span-7">
          <h2 className="step-head">{t.cta.heading}</h2>
          <p className="step-lead max-w-[48ch]">{t.cta.body}</p>
          <p className="flex flex-col gap-1 font-display font-bold">
            <a
              href={contact.emailHref}
              data-umami-event="contact-click"
              data-umami-event-method="email"
              data-umami-event-location="cta"
              className="w-fit break-all underline underline-offset-4"
            >
              {contact.email}
            </a>
            <a
              href={contact.phoneHref}
              data-umami-event="contact-click"
              data-umami-event-method="phone"
              data-umami-event-location="cta"
              className="w-fit underline underline-offset-4"
            >
              {contact.phone}
            </a>
          </p>
        </div>
        <div className="flex lg:col-span-4 lg:col-start-9 lg:justify-end">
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
