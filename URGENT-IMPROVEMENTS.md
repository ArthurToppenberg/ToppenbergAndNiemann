# Urgent improvements

Client-perspective review of tnevents.dk (Danish and English), 2026-11-04. Based on the live HTML, not a rendered browser pass, so visual polish, mobile layout and load speed are not covered.

## Verdict

The offer is clear at first glance: "Scene, lys, lyd og DJ i ét tilbud" says what we do and why it beats hiring four suppliers. The weak points come after that. A prospective client can't tell whether they can afford us, whether we work at their venue, or whether anyone has been happy with us.

## What works (keep)

- **The one-package promise** (Ét tilbud, Ét hold, Én kontakt), repeated consistently. It's the strongest hook.
- **The four-step process** (site visit, build, show, strike) makes the work feel organised.
- **Stage capacity on the stage cards**: "Til 50–100 personer" and "Til 150–300 personer". This is the most useful sentence on the site, because it lets a client match their event to a rig.
- **The ask is low effort**: date, venue and guest count.
- **Danish and English versions both exist** and their content matches.

## Priorities

1. ~~Add a price indication, even a loose one.~~ **Done:** "Fra 3.000 kr." on the U-formet scene card (includes a live light technician and a DJ all night), plus a price line in the shared CTA block and on the contact page.
2. Add a short line per past event: type, guest count, and what we supplied.
3. ~~State the service area and a response time on the contact page.~~ **Done:** "Vi svarer inden for 1 hverdag."
4. ~~Turn the equipment page into packages written in client language, with spec detail behind an expandable "technical details" section.~~ **Done:** simplified page, see issue 5.

## Issues

### 1. No way to gauge price — DONE
Originally there was no range, no "from" price and no example, so a client couldn't tell a 500 kr. hobby DJ from a 50,000 kr. production company. Fixed with a "from" price only (nothing more, since the rest depends on the client): "Fra 3.000 kr." / "From DKK 3,000" on the U-formet scene card, "Pris efter behov" on Stor tripod, and a price line in the CTA block and on the contact page.

### 2. No proof anyone was happy
- No testimonials, client logos or outcomes.
- The events page is only a title and a year per event. "Pitbull 2026" could be the artist or a venue.
- There's nothing on event type (corporate, student, private) or size.
- MARATHON BAR 2026 is live with three placeholder images. Add real photos or hide it.

**Status: open, waiting on letters of recommendation from the venues.**

**Plan once we have them**
- Get a written yes from each person to publish their name, organisation and words online.
- Add an optional `quote` field per event in `events.ts`, with the person's name, role, organisation and an optional PDF link.
- Show the quote on that event's card on the events page, in a short strip of two or three quotes on the homepage between "Tidligere events" and the closing CTA block, and as one quote on the contact page.
- Show Danish quotes untranslated on the English site, marked "(på dansk)".
- Also add one line per event (type, guest count, what we supplied), which needs facts from Arthur and Fillip: the type, guest count and scope of each event, and whether "Pitbull" is the artist or the venue.

### 3. Thin contact page — DONE
- Originally `/kontakt` was a phone number and a Gmail address, with no form, no response time and no description of what happens after a client writes.
- Done: the form is back (it opens a pre-filled email draft), a "what happens next" block, the "Fra 3.000 kr." price line, and a stated response time of 1 working day (contact page, under the submit button, and step 2 of "what happens next").
- Done: no Resend or other email API. Instead, after the draft opens the form shows the composed message with a "Kopiér besked" button and the email address, so visitors without a mail app can still send the lead.
- Done: the site now uses `kontakt@tnevents.dk`, which Cloudflare Email Routing forwards to `tneventsdk@gmail.com`. Checked at SMTP level that Cloudflare accepts `kontakt@` and rejects other addresses; a real test mail from an outside address is still worth sending. Replies from Gmail still show the Gmail address (forwarding is receive-only).

### 4. Service area is missing — DONE
Originally nothing said whether we travel outside Copenhagen or only work locally. Fixed: we work in Sjælland. "Hele Sjælland" / "All of Zealand" is now one of the hero facts on the homepage, and the contact page says "Vi kommer til hele Sjælland. Skriv, hvor eventet er."

### 5. Equipment page is written for technicians — DONE
Done: the page is simplified. The two stage cards come first (capacity, price, what's included, specs behind "Tekniske detaljer"), then a plain "Det får du" section with three cards (stage, lights, sound) in client language, then the complete inventory collapsed into one "Hele udstyrslisten" section at the bottom. Brand and product names only appear in that list. The homepage anchors (`#stage`, `#lighting`, `#sound`, `#configurations`) still work.
Done: each stage card says "Vi medbringer de højttalere, der skal til for at fylde stedet." (we bring the speakers needed to fill the venue), and the sound card says the same. No speaker counts per stage are promised.

Original problem:
- Truss specs like "Hovedrør Ø50 × 2 mm" and "Segmenter 8" mean nothing to a buyer. A client needs to know which package fits, what it includes, and what they don't have to think about.
- Brand and product names ("Stairville", "Euro-lys") mean nothing to a layperson.

### 6. Light-type tags don't match the list — DONE
We have no strobes, so the Strobes tag is removed. The smoke machine is in the full equipment list under Lys with a placeholder image (`/placeholder.svg`). Still needs a real photo, model and quantity (see the TODO in `gear.ts`).

### 7. No safety, insurance or logistics information
Outdoor events and tents are part of the pitch, so clients will look for rigging safety, liability cover and power requirements.

### 8. Weak personal proof on Om os
- "Arthur Toppenberg: DJ, International DJ" is vague. There are no sound clips or mix to hear.
- "Fillip Niemann: lysmand, der DJ'er lyset live" is charming, but neither bio says why a client should trust us with their event.
- The "Se aftermovie" button on the events page is good, but there's no single "hear the DJ" proof.

### 9. Event pages and upcoming banner — BUILT
Built: every event has its own page (`tnevents.dk/<slug>`, `/en/<slug>`), a site-wide banner lists upcoming events, and an event moves to "Tidligere events" the day after its date. Only Kampsax Winterfest (8 Jan 2027, confirmed) is upcoming; all other events are held.
Done: the past event dates are in (taken as given by Arthur, not checked against anything; the invoices only show payment dates). The International Night is now named "Kampsax International Night" everywhere (event name and the lists on the homepage and events page).
Still open (Arthur is fixing these):
- **Winterfest share preview.** The poster (`/events/kampsax-winterfest/poster.jpg`, portrait A4) is on the event page and is also the share preview. Facebook/LinkedIn crop portrait images to a wide strip, so a dedicated 1200×630 share image would show better.
- **Winterfest details.** The poster gives the times (doors 18:00, live bands 19:00, DJ 22:30, closing 03:00) but the page does not show them yet. No venue or ticket link. Add `"ticketUrl"` to its entry in `events.json` for a ticket button.
- **Look at the homepage at desktop width** with the banner showing, since the hero height was adjusted for it and has not been seen in a browser.

### Open content, not code (from the issues above)
- **#2** Letters of recommendation and a written yes to publish names and quotes; one line per event (type, guest count, what we supplied); whether "Pitbull" is the artist or the venue; real photos for Marathon Bar (placeholders now).
- **#7** Safety, insurance and logistics facts: liability cover, power requirements.
- **#8** A short mix or clip of Arthur and real credentials for Om os.
- **Smoke machine** real photo, model and quantity (placeholder image now; TODO in `gear.ts`).

## Implementation notes

- Danish is the default language. Every copy change goes in both dictionaries in `apps/web/app/lib/dictionary.ts`.
- Danish routes are localized and sit at the root (`/udstyr`, `/om-os`, `/kontakt`, `/events`). English routes are under `/en`.
- The DJ lives on Om os, not Udstyr.
- The Equipment nav item is "Udstyr", and the events page is "Tidligere events".
- Events live in `apps/web/app/lib/events.json` (slug, name, optional `nameDa`, `date` as `YYYY-MM-DD`, optional `image` and `ticketUrl`). Photos and videos stay in `events.ts`, keyed by slug. To add an upcoming event, add one entry to the JSON; it gets its own page at `tnevents.dk/<slug>` (`/en/<slug>` in English) and a spot in the banner. The day after its date it moves to "Tidligere events" by itself (pages are rebuilt hourly). A slug must not clash with a page or folder name; the build fails if it does.
