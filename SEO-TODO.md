# SEO to-do (tnevents.dk)

Ordered by impact within each section. `[ ]` = open, `[x]` = done.

## 1. Google setup

- [ ] Submit `sitemap.xml` in Search Console (the sitemap is live: 12 URLs). Check back after a day: status "Success", 12 discovered pages.
- [ ] Finish Google Business Profile verification (service-area business, address hidden).
  - [ ] Fix the verification address: city should be **Kongens Lyngby** (postal code 2800), and move the room number from the street line to "Add address line".
  - [ ] Paste the business description (Danish text, under 750 characters).
  - [ ] Service areas: Sjælland, København, Lyngby, plus up to 17 more (Frederiksberg, Gentofte, Roskilde, Hillerød, Helsingør, Ballerup, Køge, ...). Only places you would really travel to.
  - [ ] Choose the primary category (for example "DJ service" or "Event equipment rental").
  - [ ] Add website `https://tnevents.dk`, phone and email, identical to the site.
  - [ ] Add real photos of setups; hours as "by appointment".
- [ ] After a few weeks: check the Queries report in Search Console and Performance in the Business Profile.

## 2. Code changes (apps/web)

- [ ] **Add `venue` to every event in `app/lib/events.json`.** No event has one today, so no event page emits `Event` JSON-LD (`app/[slug]/page.tsx` only does it when `venue` is set). Needs the venue name for each of the 9 events.
- [ ] **Add a `summary` (1-2 sentences) to each event.** Gives each page its own meta description instead of the generic one.
- [ ] **Add an `image` to the events that lack one** (egmond-vennefest-2026, international-night-2026, kampsax-sommerfest-2026, pitbull-2026, sensommer-2026, kampsax-bbq-2026). Otherwise social previews fall back to the hero poster.
- [ ] **Add `VideoObject` JSON-LD** on event pages that have videos or an aftermovie (`name`, `description`, `thumbnailUrl`, `uploadDate`). Needs a thumbnail and upload date per video.
- [ ] Make photo alt text more specific where possible (what the photo shows, not just "name - photo N").
- [ ] Use descriptive file names for new photos and videos.
- [ ] If you get a CVR number: show it on the site (footer or contact page) with name and address.

## 3. Content

- [ ] Real **testimonials** from organisers (the section heading "Det siger arrangørerne" and the placeholder label exist in `dictionary.ts`; replace the placeholder text with real quotes).
- [ ] Fill in the **FAQ** (price, area covered, how far ahead to book, what is included) and mark it up with `FAQPage` schema.
- [ ] Decide whether to add service pages (`/dj-til-fest`, `/lys-og-lyd`, `/scene-udlejning`). This reverses the earlier choice to fold pages into the home page, so only if you want it.
- [ ] A dedicated 1200x630 image for social sharing (home and contact currently use the hero poster).

## 4. Off-site

- [ ] Ask past clients for **Google reviews** (Kampsax, DTU GE Galla, The Saxen / Marathon Bar). Biggest single factor for the profile.
- [ ] Ask the same organisers to **link to tnevents.dk** from their event pages.
- [ ] Keep name, phone number and website identical on the site, the Business Profile and Instagram.

## 5. Performance

- [ ] Run the home page through PageSpeed Insights. Check the hero video and full-size photos (Core Web Vitals).

## 6. Admin / legal (not code)

- [ ] Keep records of income and expenses, even as a hobby.
- [ ] Declare income to Skattestyrelsen. Check skat.dk for the rules on hobby income.
- [ ] Register on virk.dk (free for a sole proprietorship) if turnover becomes regular or you buy equipment for it. VAT registration is needed above 50,000 kr. in 12 months.
