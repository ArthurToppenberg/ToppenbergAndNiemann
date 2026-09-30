import Link from "next/link";
import { contact } from "../lib/contact";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-12 sm:px-8 md:flex-row md:justify-between">
        <div className="flex max-w-xs flex-col gap-4">
          <Logo className="self-start" />
          <p className="text-sm leading-relaxed text-muted-foreground">
            End-to-end events: stage, lighting, sound and music from one team.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-16 gap-y-8 text-sm">
          <div className="flex flex-col gap-2">
            <span className="eyebrow text-muted-foreground">Pages</span>
            <Link href="/catalog" className="hover:text-signal">What we bring</Link>
            <Link href="/events" className="hover:text-signal">Events</Link>
            <Link href="/contact" className="hover:text-signal">Get a quote</Link>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <span className="eyebrow text-muted-foreground">Contact</span>
            <a href={contact.phoneHref} className="hover:text-signal">{contact.phone}</a>
            <a href={contact.emailHref} className="break-all hover:text-signal">{contact.email}</a>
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
