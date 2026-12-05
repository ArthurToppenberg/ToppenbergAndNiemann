# CLAUDE.md — Toppenberg & Niemann

pnpm + Turborepo monorepo with two Next.js apps:

- `apps/web` — the website, tnevents.dk. `pnpm dev` serves it on port 3000.
- `apps/app` — "tn app" (call it that, not "tn editor"), app.tnevents.dk: the truss editor and saved
  designs, all behind login. Designs live only in the database, never in the address (`?id=` just names
  the saved design that is open). `pnpm dev` serves it on port 5335.

## There is only one database, and it is production

Arthur is the only developer, so everything runs off the production database, `pnpm dev` included.
**Don't set up a dev database** (no dev compose file, no seed data for one).

- It is the `tn-app-db` container, run from `/root/apps/tn-app` on this server, reachable from the
  host only at `127.0.0.1:5433`. The dev server connects with the git-ignored `apps/app/.env.local`.
- So whatever you do in dev is real: saved or deleted designs, accounts, and schema changes. A new
  step in `apps/app/lib/setup.ts` runs on the production data the first time the dev server uses it.
- Never test against it. For tests, start a throwaway Postgres container and remove it afterwards.

## Accounts

Better Auth, username and password, no sign-up. A new database is seeded with `admin` / `admin`.
Manage accounts with `pnpm --filter app user list|add|password|remove`.

## Deploying

Both images are built by `.github/workflows/build.yml` from the one `Dockerfile` (`APP` build arg).
Pushing to `main` deploys the website; tn app only once the repository variable `DEPLOY_TN_APP` is
`true`. Don't run `next build` in this folder: it clobbers the running dev server's `.next`.
