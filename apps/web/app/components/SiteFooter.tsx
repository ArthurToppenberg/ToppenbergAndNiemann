import Link from "next/link";
import { contact } from "../lib/contact";
import { getDictionary } from "../lib/dictionary";
import { href, type Lang } from "../lib/i18n";
import { Logo } from "./Logo";

export function SiteFooter({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-12 sm:px-8 md:flex-row md:justify-between">
        <div className="flex max-w-xs flex-col gap-4">
          <Logo className="self-start" />
        </div>
        <div className="flex flex-wrap gap-x-16 gap-y-8 text-sm">
          <div className="flex flex-col gap-2">
            <span className="eyebrow text-muted-foreground">{t.footer.pages}</span>
            <Link href={href(lang, "what-we-bring")} className="hover:text-signal">{t.nav.whatWeBring}</Link>
            <Link href={href(lang, "events")} className="hover:text-signal">{t.nav.events}</Link>
            <Link href={href(lang, "contact")} className="hover:text-signal">{t.nav.getQuote}</Link>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <span className="eyebrow text-muted-foreground">{t.footer.contact}</span>
            <a href={contact.phoneHref} data-umami-event="footer-phone" className="hover:text-signal">{contact.phone}</a>
            <a href={contact.emailHref} data-umami-event="footer-email" className="break-all hover:text-signal">{contact.email}</a>
          </div>
        </div>
      </div>
      <div className="border-t">
        <p className="eyebrow mx-auto max-w-6xl px-5 py-5 text-muted-foreground sm:px-8">
          &copy; {new Date().getFullYear()} Toppenberg &amp; Niemann
        </p>
      </div>
    </footer>
  );
}
