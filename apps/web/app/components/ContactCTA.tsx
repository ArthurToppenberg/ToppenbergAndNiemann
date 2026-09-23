import { buttonVariants } from "@app/ui/components/button";
import { Mail, Phone } from "lucide-react";
import { contact } from "../lib/contact";

export function ContactCTA() {
  return (
    <section
      id="contact"
      className="border-t bg-[#f5c242] py-16 text-[#171717] sm:py-20"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6">
        <h2 className="max-w-2xl text-4xl font-black uppercase leading-none tracking-tight sm:text-5xl">
          Planning a party? Let&rsquo;s rig it.
        </h2>
        <p className="max-w-xl">
          Tell us the date, the venue and roughly how many guests — we will come
          back with a plan for lights, sound and music.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href={contact.emailHref}
            className={buttonVariants({ variant: "default" })}
          >
            <Mail className="size-4" />
            {contact.email}
          </a>
          <a
            href={contact.phoneHref}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#171717]/40 px-4 text-sm font-medium transition-colors hover:bg-black/10"
          >
            <Phone className="size-4" />
            {contact.phone}
          </a>
        </div>
      </div>
    </section>
  );
}
