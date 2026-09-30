import { ArrowRight, Mail, Phone } from "lucide-react";
import Link from "next/link";
import { contact } from "../lib/contact";

export function ContactCTA() {
  return (
    <section id="contact" className="scroll-mt-16 bg-signal text-ink">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-16 sm:px-8 sm:py-24">
        <p className="eyebrow">Get a quote</p>
        <h2 className="text-balance max-w-3xl font-display text-6xl font-black uppercase leading-[0.9] sm:text-8xl">
          Tell us about the event
        </h2>
        <p className="max-w-xl text-lg leading-relaxed">
          Send the date, the venue and roughly how many guests. We plan the rig
          for that space and come back with one quote for stage, lighting,
          sound and music.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/contact"
            className="inline-flex h-12 items-center gap-3 bg-ink px-6 text-sm font-semibold text-signal transition-opacity hover:opacity-90"
          >
            Send event details
            <ArrowRight className="size-4 shrink-0" />
          </Link>
          <a
            href={contact.emailHref}
            className="inline-flex h-12 min-w-0 items-center gap-3 border-2 border-ink px-6 text-sm font-semibold transition-colors hover:bg-ink/10"
          >
            <Mail className="size-4 shrink-0" />
            <span className="break-all">{contact.email}</span>
          </a>
          <a
            href={contact.phoneHref}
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
