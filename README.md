# Toppenberg & Niemann

DJ duo website — landing page, event catalog, and about page. Next.js (App
Router) monorepo managed with pnpm workspaces and Turborepo, mirroring the
structure of [personalWebsite](https://github.com/ArthurToppenberg/personalWebsite).

## Structure

- `apps/web` — the Next.js site (landing, `/catalog`, `/about`)
- `packages/ui` — shared UI primitives (`@app/ui`), styled with Tailwind CSS
  v4 and shadcn/ui conventions

All content and imagery is currently placeholder — this repo scopes out the
site's layout, not final copy or assets.

## Development

```bash
pnpm install
pnpm dev
```

Runs `apps/web` on [http://localhost:3000](http://localhost:3000).

## Build

```bash
pnpm build
```

## Public media layout

```
apps/web/public/
  placeholder.svg
  events/<event-slug>/{photos,videos}/   # kampsax-sommerfest-2026, kampsax-bbq-2026, pitbull-2026, sensommer-2026
  gear/{speaker-build,truss}/      # build / setup photos and clips
```

## Event media (not in git)

`apps/web/public/events/` is gitignored and not baked into the image. On the server it is
bind-mounted read-only into the tn container from `~/apps/tn/media/events` (see
`apps/tn/docker-compose.yml` on the box), so it is served at the same `/events/...` URLs.

To publish new event media, copy it over **before** pushing code that references it:

```bash
rsync -a apps/web/public/events/ ~/apps/tn/media/events/
```

Everything else in `public/` (gear, catalog, about, hero poster) is committed and ships in the image.

- Photos are resized and converted to WebP at request time by `next/image`
  (quality 95, measured SSIM >= 0.99 vs. the originals; see `next.config.ts`). Videos are served as committed, so keep
  them web-ready (H.264/AV1, `+faststart`).
- Caddy sends `Cache-Control: public, max-age=604800` for `/events`, `/gear`,
  `/catalog` and `/hero` (see `apps/caddy/Caddyfile` on the server). Files keep their
  names when replaced, so rename a file if a change must show up before a week passes.
