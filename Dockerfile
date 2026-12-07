# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS base
RUN corepack enable && corepack prepare pnpm@10.4.1 --activate
WORKDIR /app

# One Dockerfile for both apps: APP picks the folder under apps/ ("web", the website, or "app", tn app).

# ---- install + build (full monorepo context) ----
FROM base AS builder
ARG APP=web
ENV NEXT_TELEMETRY_DISABLED=1

# Install from the manifests alone, so this layer is only rebuilt when
# dependencies change, not on every source edit. The root package.json is
# needed too: it carries pnpm.overrides, without which --frozen-lockfile fails.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY apps/app/package.json apps/app/
COPY packages/db/package.json packages/db/
COPY packages/ui/package.json packages/ui/
COPY packages/render/package.json packages/render/
COPY packages/truss/package.json packages/truss/
COPY packages/lights/package.json packages/lights/
COPY packages/gear/package.json packages/gear/
COPY packages/stage/package.json packages/stage/
COPY packages/editor/package.json packages/editor/
RUN pnpm install --frozen-lockfile

# .dockerignore excludes **/node_modules, so this can't overwrite the install.
COPY . .
# Next's incremental build cache lives outside the image layers. In CI,
# buildkit-cache-dance (see .github/workflows/build.yml) saves/restores it
# between runs; keep the target path in sync with its cache-map.
RUN --mount=type=cache,target=/app/apps/${APP}/.next/cache pnpm exec turbo run build --filter=${APP}

# ---- runtime ----
FROM node:22-bookworm-slim AS runner
ARG APP=web
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs nextjs

# `output: "standalone"` mirrors the monorepo path under the output dir, so
# apps/$APP/.next/standalone/ already contains apps/$APP/server.js, node_modules,
# etc. Copying it straight to /app puts the entrypoint at /app/apps/$APP/server.js.
COPY --from=builder --chown=nextjs:nodejs /app/apps/${APP}/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/${APP}/.next/static ./apps/${APP}/.next/static
# public/ is not in git or the image: the tn container bind-mounts the website's from ~/apps/tn/media.

# next/image's runtime optimizer writes here; standalone output doesn't
# include it, so it has to be created and owned by the runtime user up front.
RUN mkdir -p apps/${APP}/.next/cache/images && chown -R nextjs:nodejs apps/${APP}/.next/cache

USER nextjs
EXPOSE 3000
WORKDIR /app/apps/${APP}

CMD ["node", "server.js"]
