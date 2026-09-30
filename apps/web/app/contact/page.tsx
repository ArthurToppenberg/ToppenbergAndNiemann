import type { Metadata } from "next";
import { Phone } from "lucide-react";
import { contact } from "../lib/contact";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description: "Tell Toppenberg & Niemann about your event and get one quote for stage, lighting, sound and music.",
};

export default function ContactPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-24 pt-16 sm:px-8 sm:pb-32 sm:pt-24">
      <div className="flex flex-col gap-5 pb-14">
        <p className="eyebrow text-muted-foreground">Get a quote</p>
        <h1 className="text-balance max-w-4xl font-display text-6xl font-black uppercase leading-[0.9] sm:text-8xl">
          Tell us about the event
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
          We start with a site visit and a rig plan, then send one quote for
          stage, lighting, sound and music.
        </p>
      </div>
      <div className="grid gap-14 border-t pt-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <ContactForm />
        <aside className="flex flex-col gap-3 lg:border-l lg:pl-10">
          <p className="eyebrow text-muted-foreground">Prefer to talk</p>
          <a href={contact.phoneHref} className="inline-flex items-center gap-3 text-2xl font-semibold hover:text-signal">
            <Phone className="size-5 shrink-0" />
            {contact.phone}
          </a>
          <a href={contact.emailHref} className="break-all text-lg hover:text-signal">
            {contact.email}
          </a>
        </aside>
      </div>
    </main>
  );
}
