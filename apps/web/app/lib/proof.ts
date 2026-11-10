import { shown } from "./dev.ts";
import type { L } from "./i18n.ts";

// Everything on the home page that only the owners can fill in: proof that it works, the small print
// on the price, and the answers to the questions customers ask. Every entry below is a PLACEHOLDER
// (`placeholder: true`): the page shows it with a dashed yellow outline and a "Placeholder" label so it
// cannot be mistaken for real content. To go live, replace the text, delete `placeholder: true`, and
// delete the entries you do not need. An empty list hides its section completely. Placeholders only show
// on the dev server (see dev.ts); a production build leaves them out.

/** One text on the page. `placeholder` marks it as not real yet. */
export type Entry = {
  text: L;
  placeholder?: true;
  /** Slug of an event: clicking the line plays that event's aftermovie. */
  aftermovie?: string;
  /** The part of `text` that glitters, per language. Must appear in `text` word for word. */
  shine?: L;
  /** Id of an element on the home page: clicking the line scrolls there. */
  scrollTo?: string;
};

// Lines under the hero buttons that show we have done this many times, one per line.
export const socialProof: Entry[] = shown<Entry>([
  { text: { da: "6+ af DTUs fedeste sommerfester", en: "6+ of DTU's best summer parties" }, scrollTo: "past-events" },
  {
    text: {
      da: "350+ mennesker til Kampsax Sommerfest, powered af Toppenberg & Niemann",
      en: "350+ people at Kampsax Summer Party, powered by Toppenberg & Niemann",
    },
    aftermovie: "kampsax-sommerfest-2026",
    shine: { da: "Kampsax Sommerfest", en: "Kampsax Summer Party" },
  },
]);

// The small print on "Fra 3.000 kr.": VAT, hours, transport. Shown under the heading of the packages.
export const priceNote: Entry | null =
  shown<Entry>([
    {
      text: {
        da: "[Placeholder: * Pris inkl./ekskl. moms, antal timer, hvad transport koster]",
        en: "[Placeholder: * Price incl./excl. VAT, number of hours, what transport costs]",
      },
      placeholder: true,
    },
  ])[0] ?? null;

export type Testimonial = { quote: L; name: L; event: L; placeholder?: true };

// Short quotes from organisers. Up to three fit the layout.
export const testimonials: Testimonial[] = shown<Testimonial>([
  {
    quote: { da: "[Placeholder: citat fra en tilfreds arrangør]", en: "[Placeholder: quote from a happy organiser]" },
    name: { da: "[Navn, rolle]", en: "[Name, role]" },
    event: { da: "[Event]", en: "[Event]" },
    placeholder: true,
  },
  {
    quote: { da: "[Placeholder: citat fra en tilfreds arrangør]", en: "[Placeholder: quote from a happy organiser]" },
    name: { da: "[Navn, rolle]", en: "[Name, role]" },
    event: { da: "[Event]", en: "[Event]" },
    placeholder: true,
  },
  {
    quote: { da: "[Placeholder: citat fra en tilfreds arrangør]", en: "[Placeholder: quote from a happy organiser]" },
    name: { da: "[Navn, rolle]", en: "[Name, role]" },
    event: { da: "[Event]", en: "[Event]" },
    placeholder: true,
  },
]);

export type Question = { q: L; a: L; placeholder?: true };

// Questions customers ask before they book (price, hours, power, safety, insurance, how far you travel).
export const faq: Question[] = shown<Question>([
  {
    q: { da: "[Placeholder: spørgsmål, fx «Er prisen inkl. moms?»]", en: "[Placeholder: question, e.g. “Is the price incl. VAT?”]" },
    a: { da: "[Placeholder: svar]", en: "[Placeholder: answer]" },
    placeholder: true,
  },
  {
    q: { da: "[Placeholder: spørgsmål, fx «Hvor mange timer er med?»]", en: "[Placeholder: question, e.g. “How many hours are included?”]" },
    a: { da: "[Placeholder: svar]", en: "[Placeholder: answer]" },
    placeholder: true,
  },
  {
    q: { da: "[Placeholder: spørgsmål, fx «Hvad skal I bruge af strøm?»]", en: "[Placeholder: question, e.g. “What power do you need?”]" },
    a: { da: "[Placeholder: svar]", en: "[Placeholder: answer]" },
    placeholder: true,
  },
]);
