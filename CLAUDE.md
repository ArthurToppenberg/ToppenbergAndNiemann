# CLAUDE.md — Toppenberg & Niemann

pnpm + Turborepo monorepo with two Next.js apps, a database package and the stage packages:

- `apps/web` — the website, tnevents.dk. `pnpm dev` serves it on port 3000.
- `apps/app` — "tn app" (call it that, not "tn editor"), app.tnevents.dk, all behind login. A universe
  is a whole project: its truss, and later lighting and programming. `/univers/<id>` only names which
  one is open; the content lives in the database. No part is locked behind another. Built for very bad
  wifi: a universe is fetched once when opened, and after that changes are kept in the browser and
  autosaved in the background (`apps/app/lib/autosave.ts`). `pnpm dev` serves it on port 5335.
  Each part of a universe is one row of JSON (`UniversePart`) holding only what was placed, and a new part
  is added to `apps/app/lib/parts.ts` with the check its data must pass before it is saved.

- `packages/db` (`@app/db`) — everything that touches the database: the Prisma schema and
  migrations, the seed, the client and the queries. Apps import from it and write no database code of
  their own.
- `packages/render`, `truss`, `fixtures`, `objects`, `editor` (`@app/…`) — stages and the truss editor, split by
  domain. Imports go one way: `render` → `truss` → `fixtures` and `objects` → `editor` → apps, and `fixtures`
  and `objects` don't import each other. A fixture is something with DMX, and `fixtures` holds all of them and
  all their DMX data: one folder each in `packages/fixtures/src/` (its channels, emitters, sizes and 3D look).
  `objects` is everything else on a stage that isn't truss (speakers, subwoofer, DJ table and gear, smoke
  machine, the person). An emitter is the smallest part of a light DMX can light up on its own.
  The website's stage designs and everything 2D are in `apps/web/app/lib/stage/`, and are not used by tn app.
- `packages/ui` (`@app/ui`) — shared UI components.

## There is only one database, and it is production

Arthur is the only developer, so everything runs off the production database, `pnpm dev` included.
**Don't set up a dev database** (no dev compose file, no seed data for one).

- It is the `tn-app-db` container, run from `/root/apps/tn-app` on this server, reachable from the
  host only at `127.0.0.1:5433`. Locally its address is in the git-ignored `packages/db/.env.local`
  (tn app's login settings are in `apps/app/.env.local`).
- So whatever you do in dev is real: saved or deleted universes, accounts, and schema changes.
- Never test against it. For tests, start a throwaway Postgres container and remove it afterwards.

## Changing the database

Prisma writes the migrations, never you: see `.claude/rules/prisma-migrations.md`.

```bash
pnpm db:migrate <name>   # after editing schema.prisma: Prisma writes the migration
pnpm db:deploy           # applies it to the real database, and seeds one that has no account
pnpm db:status           # what is applied
pnpm db:studio           # browse the data, http://localhost:5555
```

Nothing applies migrations when an image is deployed: run `pnpm db:deploy` before pushing code that
needs one. The old image keeps running against the new schema until the push has deployed, so a
migration must not break it.

The website doesn't use the database yet. When it does: depend on `@app/db`, give the `tn` container a
`DATABASE_URL` and the `tn-app-db` network, and keep in mind that CI builds it without a database.

## Accounts

Better Auth, username and password, no sign-up. `pnpm db:deploy` gives a database without accounts `admin` / `admin`.
Anyone logged in can make an account from their menu: a random word as username and an easy password.
A password that is handed out (seed, menu or script) has to be changed at login (`User.mustChangePassword`).
Manage accounts with `pnpm --filter app user list|add|password|remove`.

## Deploying

Both images are built by `.github/workflows/build.yml` from the one `Dockerfile` (`APP` build arg).
Pushing to `main` deploys the website; tn app only once the repository variable `DEPLOY_TN_APP` is
`true`. Don't run `next build` in this folder: it clobbers the running dev server's `.next`.
