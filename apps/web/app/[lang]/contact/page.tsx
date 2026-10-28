import type { Metadata } from "next";
import { Phone } from "lucide-react";
import { notFound } from "next/navigation";
import { contact } from "../../lib/contact";
import { getDictionary } from "../../lib/dictionary";
import { isLang } from "../../lib/i18n";
import { pageMetadata } from "../../lib/metadata";
import { ContactForm } from "./ContactForm";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { contactPage } = getDictionary(lang);
  return pageMetadata(lang, "contact", { title: contactPage.title, description: contactPage.description });
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-24 pt-16 sm:px-8 sm:pb-32 sm:pt-24">
      <div className="flex flex-col gap-5 pb-14">
        <h1 className="text-balance max-w-4xl font-display text-6xl font-black uppercase leading-[0.9] sm:text-8xl">
          {t.contactPage.heading}
        </h1>
      </div>
      <div className="grid gap-14 border-t pt-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <ContactForm lang={lang} />
        <aside className="flex flex-col gap-3 lg:border-l lg:pl-10">
          <p className="eyebrow text-muted-foreground">{t.contactPage.preferToTalk}</p>
          <a href={contact.phoneHref} data-umami-event="contact-page-phone" className="inline-flex items-center gap-3 text-2xl font-semibold hover:text-signal">
            <Phone className="size-5 shrink-0" />
            {contact.phone}
          </a>
          <a href={contact.emailHref} data-umami-event="contact-page-email" className="break-all text-lg hover:text-signal">
            {contact.email}
          </a>
        </aside>
      </div>
    </main>
  );
}
