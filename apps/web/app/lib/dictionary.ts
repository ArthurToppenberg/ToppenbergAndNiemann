import type { Lang } from "./i18n.ts";

const en = {
  nav: {
    whatWeBring: "What we bring",
    catalog: "Catalog",
    events: "Events",
    getQuote: "Get a quote",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    switchLabel: "Dansk",
    switchAria: "Skift til dansk",
  },
  footer: { pages: "Pages", contact: "Contact" },
  cta: {
    heading: "Get a quote",
    body: "Send us the date, the venue and the guest count. You get a price for truss, lighting, speakers and DJ.",
    send: "Send event details",
  },
  home: {
    tagline: "Want to level up your next party?",
    seeEvents: "See previous events",
    sectionHeading: "Stage - lights - speakers",
    siteTitle: "DJ, lights & speaker rental for events",
    siteDescription:
      "Level up your next party with DJ, lights, and speakers. One team, one quote, one contact.",
  },
  catalogCard: { photoAlt: (title: string) => `Photo of ${title.toLowerCase()}` },
  whatWeBring: {
    heading: "What we bring",
    title: "What we bring",
    description: "DJ, lights, and speakers from Toppenberg & Niemann, in one quote.",
  },
  catalogPage: {
    heading: "Catalog",
    title: "Catalog",
    description: "Every component in the Toppenberg & Niemann rig: lighting, truss and sound.",
  },
  eventsPage: {
    heading: "Events",
    title: "Events",
    description:
      "Events produced by Toppenberg & Niemann: Kampsax, Pitbull, Sensommer, Marathon Bar and more.",
    playAftermovie: "Play after movie",
    aftermovieLabel: (name: string) => `${name} after movie`,
    expand: "Expand with sound",
    expandLabel: (name: string) => `Expand ${name} video with sound`,
    videoLabel: (name: string) => `${name} video`,
    photoAlt: (name: string, n: number) => `${name} photo ${n}`,
    mosaicAlt: (name: string) => `${name} photo`,
    close: "Close",
  },
  gear: {
    clickToExplore: "Click to explore",
    explore: (name: string) => `Explore ${name}`,
    supports: (capacity: string) => `Supports ${capacity}`,
    hoverHint: "Hover or tap a segment to see what it is.",
    toggleDetails: (open: boolean, name: string) => `${open ? "Hide" : "Show"} details for ${name}`,
    close: "Close",
    diagramLabel: (name: string) => `${name} truss configuration`,
  },
  contactPage: {
    heading: "Contact us",
    title: "Contact",
    description:
      "Tell Toppenberg & Niemann about your event and get one quote for DJ, lights, and speakers.",
    preferToTalk: "Prefer to talk",
  },
  form: {
    name: "Your name",
    phone: "Phone",
    date: "Date of the event",
    venue: "Venue",
    venuePlaceholder: "Tent, hall or field, and where",
    guests: "Roughly how many guests",
    notes: "Anything else",
    submit: "Open email draft",
    subject: "Event enquiry",
    lines: { name: "Name", phone: "Phone", date: "Date", venue: "Venue", guests: "Guests" },
  },
};

export type Dictionary = typeof en;

const da: Dictionary = {
  nav: {
    whatWeBring: "Hvad vi tilbyder",
    catalog: "Katalog",
    events: "Events",
    getQuote: "Få et tilbud",
    openMenu: "Åbn menu",
    closeMenu: "Luk menu",
    switchLabel: "English",
    switchAria: "Switch to English",
  },
  footer: { pages: "Sider", contact: "Kontakt" },
  cta: {
    heading: "Få et tilbud",
    body: "Send os datoen, stedet og antal gæster. Du får en pris på truss, lys, højttalere og DJ.",
    send: "Send detaljer om eventet",
  },
  home: {
    tagline: "Vil du løfte din næste fest?",
    seeEvents: "Se tidligere events",
    sectionHeading: "Scene - lys - højttalere",
    siteTitle: "DJ, lys og højttalere til events og fester",
    siteDescription:
      "Løft din næste fest med DJ, lys og højttalere. Ét hold, ét tilbud, én kontakt.",
  },
  catalogCard: { photoAlt: (title: string) => `Billede af ${title.toLowerCase()}` },
  whatWeBring: {
    heading: "Hvad vi tilbyder",
    title: "Hvad vi tilbyder",
    description: "DJ, lys og højttalere fra Toppenberg & Niemann, samlet i ét tilbud.",
  },
  catalogPage: {
    heading: "Katalog",
    title: "Katalog",
    description: "Alt udstyret hos Toppenberg & Niemann: lys, truss og lyd.",
  },
  eventsPage: {
    heading: "Events",
    title: "Events",
    description:
      "Events leveret af Toppenberg & Niemann: Kampsax, Pitbull, Sensommer, Marathon Bar og flere.",
    playAftermovie: "Se aftermovie",
    aftermovieLabel: (name: string) => `${name} aftermovie`,
    expand: "Forstør med lyd",
    expandLabel: (name: string) => `Forstør video fra ${name} med lyd`,
    videoLabel: (name: string) => `Video fra ${name}`,
    photoAlt: (name: string, n: number) => `${name} billede ${n}`,
    mosaicAlt: (name: string) => `${name} billede`,
    close: "Luk",
  },
  gear: {
    clickToExplore: "Klik for at udforske",
    explore: (name: string) => `Udforsk ${name}`,
    supports: (capacity: string) => `Til ${capacity}`,
    hoverHint: "Hold musen over eller tryk på et segment for at se, hvad det er.",
    toggleDetails: (open: boolean, name: string) =>
      `${open ? "Skjul" : "Vis"} detaljer for ${name}`,
    close: "Luk",
    diagramLabel: (name: string) => `${name}, trusskonfiguration`,
  },
  contactPage: {
    heading: "Kontakt os",
    title: "Kontakt",
    description:
      "Fortæl Toppenberg & Niemann om dit event, og få ét tilbud på DJ, lys og højttalere.",
    preferToTalk: "Foretrækker du at tale sammen",
  },
  form: {
    name: "Dit navn",
    phone: "Telefon",
    date: "Dato for eventet",
    venue: "Sted",
    venuePlaceholder: "Telt, hal eller mark, og hvor",
    guests: "Cirka hvor mange gæster",
    notes: "Andet",
    submit: "Åbn mailudkast",
    subject: "Forespørgsel på event",
    lines: { name: "Navn", phone: "Telefon", date: "Dato", venue: "Sted", guests: "Gæster" },
  },
};

const dictionaries: Record<Lang, Dictionary> = { da, en };
export const getDictionary = (lang: Lang) => dictionaries[lang];
