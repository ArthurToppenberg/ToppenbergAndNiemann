import type { Metadata } from "next";
import { Hanken_Grotesk, Libre_Franklin, Source_Serif_4 } from "next/font/google";
import { ScrollDepth } from "./components/ScrollDepth";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { UpcomingBanner } from "./components/UpcomingBanner";
import { adminPages } from "./lib/admin-pages";
import { contact } from "./lib/contact";
import { dictionary } from "./lib/dictionary";
import { splitEvents } from "./lib/events";
import { siteUrl } from "./lib/site";
import "./globals.css";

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

export function generateMetadata(): Metadata {
  const { home } = dictionary;
  return {
    metadataBase: new URL(siteUrl),
    title: { default: brand, template: `%s — ${brand}` },
    description: home.siteDescription,
    twitter: { card: "summary_large_image" },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/favicon.svg", type: "image/svg+xml" },
      ],
      apple: "/apple-touch-icon.png",
    },
  };
}

// EntertainmentBusiness is the LocalBusiness subtype closest to "we bring the stage, lights, sound and DJ".
// No street address: there is no public one, and inventing one would be worse than leaving it out.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "EntertainmentBusiness",
  name: brand,
  url: siteUrl,
  logo: `${siteUrl}/apple-touch-icon.png`,
  image: `${siteUrl}/hero/hero-poster.jpg`,
  description: dictionary.home.siteDescription,
  inLanguage: "da",
  telephone: contact.phone,
  email: contact.email,
  priceRange: "Fra 3.000 kr.",
  currenciesAccepted: "DKK",
  areaServed: { "@type": "AdministrativeArea", name: "Sjælland" },
  sameAs: [contact.instagram],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const { upcoming } = splitEvents();
  return (
    <html lang="da" className="dark" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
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
        <div className="flex min-h-svh flex-col bg-background text-foreground">
          <UpcomingBanner events={upcoming} />
          <SiteHeader adminPages={adminPages()} />
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
