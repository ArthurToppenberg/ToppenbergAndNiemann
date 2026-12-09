import type { Metadata } from "next";
import { fontVariables } from "@app/ui/fonts";
import { copy } from "../lib/copy.ts";
import "./globals.css";
import { SingleTab } from "./SingleTab";

// A tool for the team: kept out of search results.
export const metadata: Metadata = {
  title: { default: copy.name, template: `%s — ${copy.name}` },
  description: copy.description,
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="da" className="dark">
      <head>
        <script
          defer
          src="https://stats.arthurtoppenberg.dk/script.js"
          data-website-id="4f62aa66-6bc8-4468-983a-5970141e7daa"
          data-domains="app.tnevents.dk"
        />
      </head>
      <body className={`${fontVariables} antialiased`}><SingleTab>{children}</SingleTab></body>
    </html>
  );
}
