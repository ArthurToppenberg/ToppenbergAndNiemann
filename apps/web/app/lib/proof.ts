import { shown } from "./dev.ts";

// Everything on the home page that only the owners can fill in: proof that it works, the small print
// on the price, and the answers to the questions customers ask. Every entry below is a PLACEHOLDER
// (`placeholder: true`): the page shows it with a dashed yellow outline and a "Placeholder" label so it
// cannot be mistaken for real content. To go live, replace the text, delete `placeholder: true`, and
// delete the entries you do not need. An empty list hides its section completely. Placeholders only show
// on the dev server (see dev.ts); a production build leaves them out.

/** One text on the page. `placeholder` marks it as not real yet. */
export type Entry = {
  text: string;
  placeholder?: true;
  /** Slug of an event: clicking the line plays that event's aftermovie. */
  aftermovie?: string;
  /** The part of `text` that glitters. Must appear in `text` word for word. */
  shine?: string;
  /** Id of an element on the home page: clicking the line scrolls there. */
  scrollTo?: string;
};

// Lines under the hero buttons that show we have done this many times, one per line.
export const socialProof: Entry[] = shown<Entry>([
  { text: "Bag 6+ af DTUs fedeste sommerfester", scrollTo: "past-events" },
  {
    text: "350+ mennesker til Kampsax Sommerfest, powered af Toppenberg & Niemann",
    aftermovie: "kampsax-sommerfest-2026",
    shine: "Kampsax Sommerfest",
  },
]);

// The small print on "Fra 3.000 kr.": VAT, hours, transport. Shown under the heading of the packages.
export const priceNote: Entry | null =
  shown<Entry>([
    {
      text: "* Prisen er inkl. moms og dækker op til 5 timers spilletid. Transport i Storkøbenhavn er inkluderet, længere væk koster 5 kr./km.",
    },
  ])[0] ?? null;

export type Testimonial = {
  /** The full text. */
  quote: string;
  /** A short passage of `quote`, word for word, shown large. The full text then folds away behind "read more". */
  highlight?: string;
  name: string;
  /** Role or event, shown under the name. */
  event?: string;
  placeholder?: true;
};

// Short quotes from organisers. Up to three fit the layout.
export const testimonials: Testimonial[] = shown<Testimonial>([
  {
    quote:
      "I worked with the guys and attended several different events and I can say I am definitely satisfied with their service. The music was always on point, they always delivered to the taste of the guests and the vibe of the party, while also being flexible and integrating our requests into their set. The lights are also done extremely professionally and add to the experience. Looking forward to their work again!",
    highlight: "The music was always on point, they always delivered to the taste of the guests and the vibe of the party.",
    name: "Fanni Székedi",
    event: "Generalkomitéen, General Engineering",
  },
  {
    quote: "[Placeholder: citat fra en tilfreds arrangør]",
    name: "[Navn, rolle]",
    event: "[Event]",
    placeholder: true,
  },
  {
    quote: "[Placeholder: citat fra en tilfreds arrangør]",
    name: "[Navn, rolle]",
    event: "[Event]",
    placeholder: true,
  },
]);

export type Question = { q: string; a: string; placeholder?: true };

// Questions customers ask before they book (price, hours, power, safety, insurance, how far you travel).
export const faq: Question[] = shown<Question>([
  {
    q: "Er prisen inkl. moms?",
    a: "Ja, de priser, du ser på siden, er inkl. moms.",
  },
  {
    q: "Hvor mange timer er med?",
    a: "Prisen dækker op til 5 timers spilletid. Du har både DJ og lysmand med hele aftenen. Opsætning og nedtagning kommer oveni og er med i prisen. Skal festen køre længere, så skriv til os, og vi finder en løsning.",
  },
  {
    q: "Hvad skal I bruge af strøm?",
    a: "Til Bar Standard skal vi have mindst én 10 A-gruppe på 220 V, og til Udendørs Scene Standard mindst én 16 A-gruppe på 220 V. Er du i tvivl om, hvad lokalet kan, så send os et billede af tavlen, og vi tjekker det med dig.",
  },
  {
    q: "Hvor lang tid tager opsætning og nedtagning?",
    a: "Bar Standard tager 1 time at sætte op og 1 time at pakke ned. Udendørs Scene Standard tager 2 timer begge veje. Vi klarer det hele selv, så du skal ikke løfte en finger.",
  },
  {
    q: "Kører I også uden for København?",
    a: "Ja. Transport i Storkøbenhavn er inkluderet i prisen. Længere væk koster det 5 kr. pr. km.",
  },
]);

export type BehindTheScenesPhoto = { src: string; caption: string; placeholder?: true };

// "Bag scenen": photos of how we work (prep, rigging, testing, running the show, teardown). Put the files
// in public/behind-the-scenes/ and set `src` to "/behind-the-scenes/<file>". Portrait photos (3:4) fit the cards; 4 or 8 fill the rows on desktop.
// Hidden while there are none.
export const behindTheScenes: BehindTheScenesPhoto[] = shown<BehindTheScenesPhoto>([
  { src: "/behind-the-scenes/01-samling-vaerksted.jpg", caption: "Subwooferne bygger vi selv fra bunden" },
  { src: "/behind-the-scenes/02-lys-monteres.jpg", caption: "Lyset monteres på trussen" },
  { src: "/behind-the-scenes/03-truss-rigges.jpg", caption: "Truss-scenen rigges op" },
  { src: "/behind-the-scenes/04-scenen-tager-form.jpg", caption: "Scenen tager form" },
  { src: "/behind-the-scenes/05-subwoofere.jpg", caption: "Subwooferne kobles til" },
  { src: "/behind-the-scenes/06-klar.jpg", caption: "Moving heads og DJ-pult klar til aftenen" },
  { src: "/behind-the-scenes/07-dj-pult.jpg", caption: "Bag DJ-pulten" },
  { src: "/behind-the-scenes/08-pakket.jpg", caption: "Alt pakket i traileren igen" },
]);
