import type { Lang } from "./i18n.ts";

const en = {
  nav: {
    about: "About us",
    catalog: "Equipment",
    events: "Previous events",
    getQuote: "Get a quote",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    switchLabel: "Dansk",
    switchAria: "Skift til dansk",
  },
  footer: { pages: "Pages", contact: "Contact", follow: "Follow", top: "Back to top" },
  cta: {
    heading: "Level up your next party.",
    body: "Send us the date, the venue and the guest count. You get a price for truss, lighting, speakers and DJ.",
    send: "Send event details",
  },
  home: {
    seeEvents: "See previous events",
    hero: {
      statement: "Stage, lights, sound and DJ in one quote.",
      facts: ["One quote", "One team", "One contact", "Speakers built in-house", "From site visit to strike"],
      parts: [
        { name: "Truss" },
        { name: "Lighting" },
        { name: "Speakers" },
        { name: "Stages" },
      ],
      portraitAlt: "Toppenberg at the decks at Kampsax Summer Party, with truss and speakers behind",
    },
    intro: {
      heading: "The whole night. One quote.",
      captionA: "Truss, lights, speakers and DJ, built, run and struck by the same team.",
      captionB: "You have one contact from site visit to strike.",
      imageAlt: "Lights and truss over the dance floor at Kampsax Summer Party",
    },
    marquee: ["Stage", "Lights", "Sound", "DJ", "One quote"],
    rig: {
      heading: "The rig",
      groups: [
        { name: "Stage", summary: "Truss that turns a tent, hall or field into a stage." },
        { name: "Lighting", summary: "LED bars and moving heads, run live all night." },
        { name: "Sound", summary: "Full-range PA and subwoofers, many built in-house." },
      ],
      quantity: (n: number) => `${n} in stock`,
      allGear: "See all the equipment",
    },
    how: {
      heading: "From site visit to strike",
      steps: [
        { lead: "First, the site visit.", body: "We look at the venue and plan the stage, lighting and sound for that space.", alt: "The planned truss stage as a rendering" },
        { lead: "Then the build.", body: "We set up the rig and check everything before the doors open.", alt: "DJ booth rigged under truss at Kampsax Summer Party" },
        { lead: "On the night.", body: "We run the show: lights, sound and music.", alt: "The crowd at Kampsax Summer Party" },
        { lead: "Afterwards, the strike.", body: "We take it all down, so you only worry about the guest list.", alt: "Truss and fog at Kampsax Summer Party" },
      ],
    },
    gallery: {
      lines: ["Past", "events"],
      sentence: "Kampsax, DTU International Night, Pitbull and Sensommer.",
      printAlt: (n: number) => `Photo ${n} from Kampsax Summer Party`,
    },
    siteTitle: "DJ, lights & speaker rental for events",
    siteDescription:
      "Level up your next party with DJ, lights, and speakers. One team, one quote, one contact.",
  },
  catalogCard: { photoAlt: (title: string) => `Photo of ${title.toLowerCase()}` },
  aboutPage: {
    heading: "About us",
    lead: "Filip Niemann and Arthur Toppenberg are behind TNevents.",
    title: "About us",
    description: "Meet Filip Niemann and Arthur Toppenberg, the two behind Toppenberg & Niemann.",
    people: [
      {
        name: "Arthur Toppenberg",
        role: "DJ",
        text: "International DJ who adapts the set to any setting.",
        link: "Instagram",
        photoAlt: "Arthur Toppenberg at the decks at Kampsax Summer Party",
      },
      {
        name: "Filip Niemann",
        role: "Lighting",
        text: "Light technician who DJs the lights live, all night.",
        photoAlt: "Moving heads and light bars over the dance floor at Kampsax Summer Party",
      },
    ],
    together: "One team, one quote, one contact.",
    heroAlt: "The dance floor at one of our events",
    stripAlt: (n: number) => `Photo ${n} from Kampsax Summer Party`,
  },
  catalogPage: {
    heading: "Equipment",
    lead: "All the equipment: lights, truss and speakers.",
    title: "Equipment",
    description: "Every component in the Toppenberg & Niemann rig: lighting, truss and sound.",
  },
  eventsPage: {
    heading: "Previous events",
    lead: "Kampsax, DTU International Night, Pitbull and Sensommer.",
    title: "Previous events",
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
    close: "Close",
    diagramLabel: (name: string) => `${name} truss configuration`,
  },
  contactPage: {
    heading: "Contact us",
    lead: "Tell us about the event and you get one quote.",
    photoAlt: "Toppenberg at the decks at Kampsax Summer Party",
    stripAlt: (n: number) => `Photo ${n} from Kampsax Summer Party`,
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
    about: "Om os",
    catalog: "Udstyr",
    events: "Tidligere events",
    getQuote: "Få et tilbud",
    openMenu: "Åbn menu",
    closeMenu: "Luk menu",
    switchLabel: "English",
    switchAria: "Switch to English",
  },
  footer: { pages: "Sider", contact: "Kontakt", follow: "Følg", top: "Til toppen" },
  cta: {
    heading: "Løft din næste fest.",
    body: "Send os datoen, stedet og antal gæster. Du får en pris på truss, lys, højttalere og DJ.",
    send: "Send detaljer om eventet",
  },
  home: {
    seeEvents: "Se tidligere events",
    hero: {
      statement: "Scene, lys, lyd og DJ i ét tilbud.",
      facts: ["Ét tilbud", "Ét hold", "Én kontakt", "Selvbyggede højttalere", "Fra besigtigelse til nedtagning"],
      parts: [
        { name: "Truss" },
        { name: "Lys" },
        { name: "Højttalere" },
        { name: "Scener" },
      ],
      portraitAlt: "Toppenberg ved dækkene til Kampsax Sommerfest, med truss og højttalere bagved",
    },
    intro: {
      heading: "Hele aftenen. Ét tilbud.",
      captionA: "Truss, lys, højttalere og DJ bygges, køres og pakkes ned af det samme hold.",
      captionB: "Du har én kontakt fra besigtigelse til nedtagning.",
      imageAlt: "Lys og truss over dansegulvet til Kampsax Sommerfest",
    },
    marquee: ["Scene", "Lys", "Lyd", "DJ", "Ét tilbud"],
    rig: {
      heading: "Udstyret",
      groups: [
        { name: "Scene", summary: "Truss, der gør et telt, en hal eller en mark til en scene." },
        { name: "Lys", summary: "LED-bjælker og moving heads, kørt live hele natten." },
        { name: "Lyd", summary: "Fuldt PA og subwoofere, mange bygget selv." },
      ],
      quantity: (n: number) => `${n} på lager`,
      allGear: "Se alt udstyret",
    },
    how: {
      heading: "Fra besigtigelse til nedtagning",
      steps: [
        { lead: "Først besigtigelsen.", body: "Vi ser på stedet og planlægger scene, lys og lyd til netop det rum.", alt: "Den planlagte trussscene som tegning" },
        { lead: "Så opbygningen.", body: "Vi stiller anlægget op og tjekker alt, før dørene åbner.", alt: "DJ-bord rigget under truss til Kampsax Sommerfest" },
        { lead: "Om aftenen.", body: "Vi kører showet: lys, lyd og musik.", alt: "Publikum til Kampsax Sommerfest" },
        { lead: "Bagefter nedtagningen.", body: "Vi tager det hele ned, så du kun skal tænke på gæstelisten.", alt: "Truss og røg til Kampsax Sommerfest" },
      ],
    },
    gallery: {
      lines: ["Tidligere", "events"],
      sentence: "Kampsax, DTU International Night, Pitbull og Sensommer.",
      printAlt: (n: number) => `Billede ${n} fra Kampsax Sommerfest`,
    },
    siteTitle: "DJ, lys og højttalere til events og fester",
    siteDescription:
      "Løft din næste fest med DJ, lys og højttalere. Ét hold, ét tilbud, én kontakt.",
  },
  catalogCard: { photoAlt: (title: string) => `Billede af ${title.toLowerCase()}` },
  aboutPage: {
    heading: "Om os",
    lead: "Filip Niemann og Arthur Toppenberg står bag TNevents.",
    title: "Om os",
    description: "Mød Filip Niemann og Arthur Toppenberg, de to bag Toppenberg & Niemann.",
    people: [
      {
        name: "Arthur Toppenberg",
        role: "DJ",
        text: "International DJ, der tilpasser sættet til enhver stemning.",
        link: "Instagram",
        photoAlt: "Arthur Toppenberg ved dækkene til Kampsax Sommerfest",
      },
      {
        name: "Filip Niemann",
        role: "Lys",
        text: "Lysmand, der DJ'er lyset live, hele natten.",
        photoAlt: "Moving heads og lysbjælker over dansegulvet til Kampsax Sommerfest",
      },
    ],
    together: "Ét hold, ét tilbud, én kontakt.",
    heroAlt: "Dansegulvet til et af vores events",
    stripAlt: (n: number) => `Billede ${n} fra Kampsax Sommerfest`,
  },
  catalogPage: {
    heading: "Udstyr",
    lead: "Alt udstyret: lys, truss og højttalere.",
    title: "Udstyr",
    description: "Alt udstyret hos Toppenberg & Niemann: lys, truss og lyd.",
  },
  eventsPage: {
    heading: "Tidligere events",
    lead: "Kampsax, DTU International Night, Pitbull og Sensommer.",
    title: "Tidligere events",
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
    close: "Luk",
    diagramLabel: (name: string) => `${name}, trusskonfiguration`,
  },
  contactPage: {
    heading: "Kontakt os",
    lead: "Fortæl os om eventet, så får du ét tilbud.",
    photoAlt: "Toppenberg ved dækkene til Kampsax Sommerfest",
    stripAlt: (n: number) => `Billede ${n} fra Kampsax Sommerfest`,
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
