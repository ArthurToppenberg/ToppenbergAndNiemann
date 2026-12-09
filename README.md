# Toppenberg & Niemann

DJ duo website — landing page, event catalog, and about page. Next.js (App
Router) monorepo managed with pnpm workspaces and Turborepo, mirroring the
structure of [personalWebsite](https://github.com/ArthurToppenberg/personalWebsite).

## Structure

- `apps/web` — the Next.js site (landing, `/catalog`, `/about`)
- `packages/db` — the database (`@app/db`): Prisma schema, migrations and queries
- `apps/app` — tn app (app.tnevents.dk): universes with their truss editor, behind login
- `packages/{render,truss,fixtures,objects,editor}` — stages and the truss editor, one package per domain. The
  website's stage designs and their 2D drawings are in `apps/web/app/lib/stage/` (see its `README.md`)
- `packages/ui` — shared UI primitives (`@app/ui`), styled with Tailwind CSS
  v4; its components are shadcn/ui on Base UI (add more with `pnpm dlx shadcn@latest add` in that folder)

All content and imagery is currently placeholder — this repo scopes out the
site's layout, not final copy or assets.

## Development

```bash
pnpm install
pnpm dev
```

Runs `apps/web` on [http://localhost:3000](http://localhost:3000) and `apps/app` on
[http://localhost:5335](http://localhost:5335).

## Build

```bash
pnpm build
```

## Public folder (not in git)

```
apps/web/public/
  favicon.*, apple-touch-icon.png, placeholder.svg
  about/, catalog/, gear/, hero/
  events/<event-slug>/{photos,videos}/
```

All of `apps/web/public/` is gitignored and not baked into the image, so GitHub holds no media. On the
server it is bind-mounted read-only into the tn container from `~/apps/tn/media` (see
`apps/tn/docker-compose.yml` on the box), so it is served at the same URLs as before.

To publish media, mirror it to the server **before** pushing code that references it:

```bash
pnpm --filter web media:sync
```

This makes `~/apps/tn/media` an exact copy of `public/`: anything missing locally is deleted from the
server (it refuses to run if `public/` is empty). A git pre-commit hook (`.git/hooks/pre-commit`, local
to the server) runs it on every commit. Caddy caches `/events`, `/gear`, `/catalog` and `/hero` for a
week, so give a replaced file a new name. A fresh clone has an empty `public/`; this server's copy is
the only one, so back it up elsewhere.

- Photos are resized and converted to WebP at request time by `next/image`
  (quality 95, measured SSIM >= 0.99 vs. the originals; see `next.config.ts`). Videos are served as-is, so keep
  them web-ready (H.264/AV1, `+faststart`).
- Caddy sends `Cache-Control: public, max-age=604800` for `/events`, `/gear`,
  `/catalog` and `/hero` (see `apps/caddy/Caddyfile` on the server). Files keep their
  names when replaced, so rename a file if a change must show up before a week passes.
