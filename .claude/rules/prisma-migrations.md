# Prisma writes the migrations. Never by hand.

- Never write or edit anything under `packages/db/prisma/migrations/` yourself: no hand-written SQL,
  no folders or `migration_lock.toml` you make, no `migrate diff` output saved as a migration.
- To change the database: edit `packages/db/prisma/schema.prisma`, run `pnpm db:migrate <name>`
  (`prisma migrate dev --create-only` against a throwaway Postgres), read the result, then
  `pnpm db:deploy`.
- Rows a new database needs, such as the first account, go in `packages/db/prisma/seed.ts`, not in a
  migration.
- If a generated migration is wrong and not applied yet, delete it, fix the schema and generate again.
  If the schema can't express what is needed, ask Arthur instead of editing the SQL.
- There is only the production database: never run `prisma migrate dev`, `prisma migrate reset` or
  `prisma db push` against it. Dev offers to reset it when it finds drift.
