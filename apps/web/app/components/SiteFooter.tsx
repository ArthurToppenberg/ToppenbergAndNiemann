import Link from "next/link";
import { contact } from "../lib/contact";
import { dictionary } from "../lib/dictionary";
import { paths } from "../lib/routes";
import { Logo } from "@app/ui/components/logo";

// A short, ordinary footer: who we are and how to reach us.
export function SiteFooter() {
  const t = dictionary;
  const link = "py-1 hover:text-signal";
  return (
    <footer className="frame bg-surface py-16">
      <div className="flex flex-wrap items-start justify-between gap-x-16 gap-y-10">
        <Link href={paths.home} aria-label="Toppenberg & Niemann" className="transition-opacity hover:opacity-85">
          <Logo />
        </Link>
        <div className="flex flex-col font-display text-base font-medium">
          <a
            href={contact.emailHref}
            data-umami-event="contact-click"
            data-umami-event-method="email"
            data-umami-event-location="footer"
            className={link}
          >
            {contact.email}
          </a>
          <a
            href={contact.phoneHref}
            data-umami-event="contact-click"
            data-umami-event-method="phone"
            data-umami-event-location="footer"
            className={link}
          >
            {contact.phone}
          </a>
        </div>
        <div className="flex flex-col font-display text-base font-medium">
          <a href={contact.instagram} target="_blank" rel="noopener noreferrer" className={link}>
            Instagram
          </a>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 pt-12 font-display text-sm text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} Toppenberg &amp; Niemann</p>
        <a href="#" className="py-2 hover:text-signal">
          {t.footer.top}
        </a>
      </div>
    </footer>
  );
}
