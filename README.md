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

## Media in Docker images (temporary solution)

`apps/web/public/` holds far more media than the site uses (~660 MB), and the
Dockerfile copies `public/` into the image. As a stopgap, the root
`.dockerignore` is an **allowlist**: everything in `apps/web/public/` is
excluded except the files the site actually references
(`placeholder.svg` and `kampsax sommerfest 2026/aftermovie.mp4`).

- **When a page starts using a new file from `public/`, add a `!apps/web/public/...`
  line for it in `.dockerignore`**, otherwise it won't exist in the deployed
  image. (Files under a folder also need that folder's `**` exclusion re-stated;
  copy the `kampsax sommerfest 2026` pattern.)
- This is a temporary solution. The intended long-term fix is to move unused
  and source media out of the repo (or to external/object storage) and serve
  the site's media from there, at which point the allowlist can go.
- `aftermovie.mp4` was re-encoded (H.264, no audio, ~1.5 Mbps, faststart) to
  shrink it from 72 MB to ~29 MB. Keep new background videos similarly small.
