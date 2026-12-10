# Code smells

## Files over 500 lines

Counted on 2026-12-11 from source files tracked by git (ts, tsx, js, sh, py, css, prisma, sql). Prisma migrations and `.claude/skills/security-audit/` are left out. Only line counts were checked; the files were not read.

| Lines | File | Note |
|---|---|---|
| 961 | `apps/app/app/Programming.tsx` | Biggest file. Has uncommitted changes, and `CurveEditor.tsx` is new beside it. |
| 770 | `apps/web/app/components/saxen/saxen-engine.ts` | |
| 568 | `packages/editor/src/show-engine.ts` | Just over the limit. Has uncommitted changes. |
| 557 | `packages/editor/src/editor-engine.ts` | Just over the limit. |
