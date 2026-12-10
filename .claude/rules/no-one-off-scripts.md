# No one-off scripts

Do not write a one-off script, and do not run a one-off command, to carry old data over to a new feature.
Examples of what is not allowed: a script that rewrites saved universes to a new format, backfills a new
field, converts old parts, or fixes up existing rows once.

- A new feature is built so that it works on its own. The code reads and writes the data the way the
  feature now defines it. It does not need a migration script to make the old data fit.
- This holds for scripts you run and then delete, for scripts you leave in the repo, and for inline
  `node -e`, `psql` or Prisma client calls that change existing data. Everything is the production
  database, so each of these changes real data.
- Schema changes still go through Prisma, see `prisma-migrations.md`. That is the one way the database
  structure changes. This rule is about data, and about code that exists only to move data once.

Only when Arthur says plainly that a one-off script is okay, for that specific change, may you write
one. His approval covers that change only, not the next one.

If a feature seems to need old data converted, ask first.
