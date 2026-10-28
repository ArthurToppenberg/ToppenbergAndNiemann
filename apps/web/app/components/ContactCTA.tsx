import { ArrowRight, Mail, Phone } from "lucide-react";
import Link from "next/link";
import { contact } from "../lib/contact";
import { getDictionary } from "../lib/dictionary";
import { href, type Lang } from "../lib/i18n";

export function ContactCTA({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  return (
    <section id="contact" className="scroll-mt-16 bg-signal text-ink">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-16 sm:px-8 sm:py-24">
        <h2 className="text-balance max-w-3xl font-display text-6xl font-black uppercase leading-[0.9] sm:text-8xl">
          {t.cta.heading}
        </h2>
        <p className="max-w-xl text-lg leading-relaxed">
          {t.cta.body}
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href={href(lang, "contact")}
            data-umami-event="cta-send-message"
            className="inline-flex h-12 items-center gap-3 bg-ink px-6 text-sm font-semibold text-signal transition-opacity hover:opacity-90"
          >
            {t.cta.send}
            <ArrowRight className="size-4 shrink-0" />
          </Link>
          <a
            href={contact.emailHref}
            data-umami-event="cta-email"
            className="inline-flex h-12 min-w-0 items-center gap-3 border-2 border-ink px-6 text-sm font-semibold transition-colors hover:bg-ink/10"
          >
            <Mail className="size-4 shrink-0" />
            <span className="break-all">{contact.email}</span>
          </a>
          <a
            href={contact.phoneHref}
            data-umami-event="cta-phone"
            className="inline-flex h-12 items-center gap-3 border-2 border-ink px-6 text-sm font-semibold transition-colors hover:bg-ink/10"
          >
            <Phone className="size-4 shrink-0" />
            {contact.phone}
          </a>
        </div>
      </div>
    </section>
  );
}
