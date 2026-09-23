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
