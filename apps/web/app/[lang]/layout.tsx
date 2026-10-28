import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Big_Shoulders, Hanken_Grotesk, IBM_Plex_Mono } from "next/font/google";
import { MotionProvider } from "../components/MotionProvider";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { contact } from "../lib/contact";
import { getDictionary } from "../lib/dictionary";
import { href, isLang, langs, type Lang } from "../lib/i18n";
import { siteUrl } from "../lib/site";
import "../globals.css";

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
});

const bigShoulders = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  // next/font has no fallback metrics for Big Shoulders and warns on every build.
  adjustFontFallback: false,
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const brand = "Toppenberg & Niemann";

export const dynamicParams = false;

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
  return (
    <html lang={lang} className="dark">
      <head>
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
        className={`${hanken.variable} ${bigShoulders.variable} ${plexMono.variable} antialiased`}
      >
        <MotionProvider>
          <div className="flex min-h-screen flex-col bg-background text-foreground">
            <SiteHeader lang={lang} />
            <div className="flex min-h-0 flex-1 flex-col">{children}</div>
            <SiteFooter lang={lang} />
          </div>
        </MotionProvider>
      </body>
    </html>
  );
}
