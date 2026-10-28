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

## Media in Docker images

`apps/web/public/` is copied into the image, but only what the site references
ships: the Dockerfile's builder stage runs `node apps/web/scripts/media.mjs --prune`,
which fails the build if a referenced file is missing and deletes every
unreferenced file from `public/` (inside the image only, never in git).

- A file counts as referenced if its URL path appears as an exact string literal
  in `app/`, or as a string in the data exported by `app/lib/{catalog,events,gear}.ts`.
  **Never build a media path at runtime** (`src.replace(...)`, template literals
  with `${}`), or the file gets pruned and 404s in production.
- `pnpm --filter web media:check` shows what ships and what is unused.
- Unused and raw source media lives in `apps/web/media/` (gitignored and
  dockerignored), not in `public/`.
- Photos are resized and converted to WebP at request time by `next/image`
  (quality 95, measured SSIM >= 0.99 vs. the originals; see `next.config.ts`). Videos are served as committed, so keep
  them web-ready (H.264/AV1, `+faststart`).
- Caddy sends `Cache-Control: public, max-age=604800` for `/events`, `/gear`,
  `/catalog` and `/hero` (see `apps/caddy/Caddyfile` on the server). Files keep their
  names when replaced, so rename a file if a change must show up before a week passes.
