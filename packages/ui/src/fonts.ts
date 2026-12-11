import { Hanken_Grotesk, Libre_Franklin, Michroma, Source_Serif_4 } from "next/font/google";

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

// Wide, squared-off lettering in the style of Eurostile, for the frame counter of the 3D views.
const michroma = Michroma({
  variable: "--font-michroma",
  subsets: ["latin"],
  weight: "400",
  preload: false,
});

/** Goes on <body>: defines the font variables styles/tn.css uses. */
export const fontVariables = `${hanken.variable} ${franklin.variable} ${sourceSerif.variable} ${michroma.variable}`;
