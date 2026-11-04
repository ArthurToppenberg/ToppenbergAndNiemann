import Link from "next/link";
import { contact } from "../lib/contact";
import { getDictionary } from "../lib/dictionary";
import { href, type Lang, type RouteKey } from "../lib/i18n";
import { Monument } from "./Monument";

const PAGE_ROUTES = ["about", "catalog", "events", "contact"] as const satisfies readonly RouteKey[];

// The name comes first and runs the full width; the ways to reach us sit under it.
export function SiteFooter({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const otherLang: Lang = lang === "da" ? "en" : "da";
  const pageLabel = {
    about: t.nav.about,
    catalog: t.nav.catalog,
    events: t.nav.events,
    contact: t.nav.getQuote,
  };
  const link = "block py-1 text-base hover:text-signal";
  return (
    <footer className="@container frame flex min-h-[80svh] flex-col justify-between gap-20 bg-surface pb-8 pt-12 sm:pt-16">
      <Monument className="text-signal" />

      <div className="grid gap-12 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-1 font-display font-bold lg:col-span-5">
          <a
            href={contact.emailHref}
            data-umami-event="contact-click"
            data-umami-event-method="email"
            data-umami-event-location="footer"
            className="break-words text-[1.625rem] leading-tight text-signal hover:underline sm:text-4xl"
          >
            {contact.email}
          </a>
          <a
            href={contact.phoneHref}
            data-umami-event="contact-click"
            data-umami-event-method="phone"
            data-umami-event-location="footer"
            className="text-[1.625rem] leading-tight text-signal hover:underline sm:text-4xl"
          >
            {contact.phone}
          </a>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 font-display sm:grid-cols-3 lg:col-span-6 lg:col-start-7">
          <nav aria-label={t.footer.pages} className="flex flex-col">
            <p className="pb-2 font-bold">{t.footer.pages}</p>
            {PAGE_ROUTES.map((route) => (
              <Link key={route} href={href(lang, route)} className={link}>
                {pageLabel[route]}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col">
            <p className="pb-2 font-bold">{t.footer.follow}</p>
            <a href={contact.instagram} target="_blank" rel="noopener noreferrer" className={link}>
              Instagram
            </a>
          </div>
          <div className="flex flex-col">
            <p className="pb-2 font-bold">{lang === "da" ? "Sprog" : "Language"}</p>
            <Link
              href={href(otherLang, "home")}
              hrefLang={otherLang}
              lang={otherLang}
              aria-label={t.nav.switchAria}
              className={link}
            >
              {t.nav.switchLabel}
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 font-display text-base">
        <p>
          &copy; {new Date().getFullYear()} Toppenberg &amp; Niemann
        </p>
        <a href="#" className="py-2 hover:text-signal">
          {t.footer.top}
        </a>
      </div>
    </footer>
  );
}
