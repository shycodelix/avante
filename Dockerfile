# Avante Esports — production image.
#
# Next.js (App Router) with ISR, so this is a server app: it runs `next start`
# rather than exporting static files. Nothing here needs a secret — the site
# builds and runs entirely from the seed data in `src/data`. Live provider keys
# (see .env.example) are injected as environment variables at runtime.
#
# The base image is pinned. The build installs from the lockfile, compiles, and
# the runtime image carries only what `next start` needs.

FROM node:22-slim AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=8080

COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/.next ./.next
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/package.json ./package.json
COPY --from=builder --chown=node:node /app/next.config.ts ./next.config.ts

# The runtime writes ISR and fetch caches under .next/cache, so it runs as the
# image's own user rather than root.
USER node

EXPOSE 8080

# Shell form so ${PORT} is expanded; the platform assigns it.
CMD ["sh", "-c", "npx next start -H 0.0.0.0 -p ${PORT:-8080}"]
