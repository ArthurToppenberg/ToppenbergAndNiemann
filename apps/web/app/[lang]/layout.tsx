import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Hanken_Grotesk, Libre_Franklin, Source_Serif_4 } from "next/font/google";
import { MotionProvider } from "../components/MotionProvider";
import { Reveal } from "../components/Reveal";
import { ScrollDepth } from "../components/ScrollDepth";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { BANNER_HEIGHT, UpcomingBanner } from "../components/UpcomingBanner";
import { contact } from "../lib/contact";
import { getDictionary } from "../lib/dictionary";
import { events, splitEvents } from "../lib/events";
import { href, isLang, langs, type Lang } from "../lib/i18n";
import { siteUrl } from "../lib/site";
import "../globals.css";

// Hanken Grotesk is only for the logo name-plate, which keeps its original lettering.
const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
});

const franklin = Libre_Franklin({
  variable: "--font-franklin",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
});

const brand = "Toppenberg & Niemann";

export const dynamicParams = false;

// The banner lists upcoming events, which changes with the calendar, so pages are rebuilt hourly.
export const revalidate = 3600;

export const generateStaticParams = () => langs.map((lang) => ({ lang }));

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { home } = getDictionary(lang);
  return {
    metadataBase: new URL(siteUrl),
    title: { default: `${home.siteTitle} — ${brand}`, template: `%s — ${brand}` },
    description: home.siteDescription,
    twitter: { card: "summary_large_image" },
  };
}

const jsonLd = (lang: Lang) => ({
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: brand,
  url: `${siteUrl}${href(lang, "home") === "/" ? "" : href(lang, "home")}`,
  image: `${siteUrl}/hero/hero-poster.jpg`,
  description: getDictionary(lang).home.siteDescription,
  inLanguage: lang,
  telephone: contact.phone,
  email: contact.email,
  areaServed: "DK",
});

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const { upcoming } = splitEvents();
  return (
    <html lang={lang} className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(lang)) }}
        />
        <script
          defer
          src="https://stats.arthurtoppenberg.dk/script.js"
          data-website-id="4f62aa66-6bc8-4468-983a-5970141e7daa"
          data-domains="tnevents.dk"
        />
      </head>
      <body
        className={`${hanken.variable} ${franklin.variable} ${sourceSerif.variable} antialiased`}
      >
        <ScrollDepth />
        <Reveal />
        <MotionProvider>
          <div
            className="flex min-h-svh flex-col bg-background text-foreground"
            style={upcoming.length > 0 ? ({ "--banner-h": BANNER_HEIGHT } as React.CSSProperties) : undefined}
          >
            <UpcomingBanner lang={lang} events={upcoming} />
            <SiteHeader lang={lang} eventSlugs={events.map((e) => e.slug)} />
            <div className="flex min-h-0 flex-1 flex-col">{children}</div>
            <SiteFooter lang={lang} />
          </div>
        </MotionProvider>
      </body>
    </html>
  );
}
