import type { Metadata } from "next";
import Image from "next/image";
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

const strip = [
  "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_064.jpg",
  "/events/kampsax-sommerfest-2026/photos/kampsax_sensommerfest_028.jpg",
  "/gear/lights/kampsax-sommerfest.jpeg",
];

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <main className="frame w-full pb-24 pt-16 sm:pb-32 sm:pt-24">
      <div className="flex flex-col gap-8 pb-16 sm:pb-20">
        <h1 data-reveal className="step-giant max-w-[9ch] text-balance">
          {t.contactPage.heading}
        </h1>
        <p data-reveal style={{ "--d": "120ms" } as React.CSSProperties} className="step-lead max-w-[28ch]">
          {t.contactPage.lead}
        </p>
      </div>
      <div className="grid gap-16 lg:grid-cols-12 lg:gap-x-8">
        <div className="lg:col-span-6">
          <ContactForm lang={lang} />
        </div>
        <aside className="flex min-w-0 flex-col gap-10 lg:col-span-5 lg:col-start-8">
          <div data-reveal style={{ "--d": "200ms" } as React.CSSProperties} className="flex flex-col gap-1">
            <p className="step-lead pb-3">{t.contactPage.preferToTalk}</p>
            <a
              href={contact.phoneHref}
              data-umami-event="contact-click"
              data-umami-event-method="phone"
              data-umami-event-location="contact-page"
              className="font-display text-[1.625rem] font-bold leading-tight text-signal hover:underline sm:text-4xl"
            >
              {contact.phone}
            </a>
            <a
              href={contact.emailHref}
              data-umami-event="contact-click"
              data-umami-event-method="email"
              data-umami-event-location="contact-page"
              className="break-words font-display text-[1.625rem] font-bold leading-tight text-signal hover:underline sm:text-4xl"
            >
              {contact.email}
            </a>
            <p className="pt-3 font-display text-lg font-bold leading-tight">{t.contactPage.price}</p>
            <p className="font-display text-lg font-bold leading-tight">{t.contactPage.response}</p>
            <p className="text-muted-foreground">{t.contactPage.area}</p>
          </div>
          <div data-reveal style={{ "--d": "260ms" } as React.CSSProperties} className="flex flex-col gap-4">
            <h2 className="step-lead">{t.contactPage.nextHeading}</h2>
            <ol className="flex flex-col gap-3">
              {t.contactPage.next.map((step, i) => (
                <li key={step} className="grid grid-cols-[2rem_minmax(0,1fr)] items-baseline gap-x-3">
                  <span className="font-display text-lg font-bold text-signal">{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div data-reveal style={{ "--d": "300ms" } as React.CSSProperties} className="relative aspect-[3/2] w-full overflow-hidden bg-surface-2">
            <Image
              src="/events/kampsax-sommerfest-2026/photos/toppenbergDJ.jpg"
              alt={t.contactPage.photoAlt}
              fill
              className="object-cover"
              sizes="(min-width: 1024px) 40vw, 100vw"
            />
          </div>
        </aside>
      </div>
      <div className="grid gap-2 pt-24 sm:grid-cols-3 sm:pt-32">
        {strip.map((src, i) => (
          <div key={src} data-reveal style={{ "--d": `${i * 100}ms` } as React.CSSProperties} className="relative aspect-[4/3] overflow-hidden bg-surface-2">
            <Image src={src} alt={t.contactPage.stripAlt(i + 1)} fill className="object-cover" sizes="(min-width: 640px) 33vw, 100vw" />
          </div>
        ))}
      </div>
    </main>
  );
}
