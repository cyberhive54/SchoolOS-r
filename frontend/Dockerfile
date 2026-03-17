# ── Stage 1: Builder ──────────────────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

RUN npm install -g pnpm@9

# Copy manifest only (no workspace lockfile in standalone context)
COPY package.json ./

# Install all dependencies — no frozen-lockfile because this app is deployed
# standalone without the pnpm workspace root lockfile
RUN pnpm install --no-frozen-lockfile

# Copy source
COPY . .

# NEXT_PUBLIC_* vars are baked into the JS bundle at build time.
# Pass them as build args: docker build --build-arg NEXT_PUBLIC_API_URL=https://api.yourschool.com
ARG NEXT_PUBLIC_API_URL=http://localhost:4000/v1
ARG NEXT_PUBLIC_PLATFORM_DOMAIN=localhost
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_PUBLIC_PLATFORM_DOMAIN=${NEXT_PUBLIC_PLATFORM_DOMAIN}

RUN pnpm run build

# ── Stage 2: Production (Next.js standalone output) ───────────────────────────
FROM node:22-alpine AS production

WORKDIR /app

# Next.js standalone output bundles everything needed — no separate install
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Copy public assets (fonts, images, favicons etc.)
COPY --from=builder /app/public ./public

USER node

EXPOSE 3000

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

CMD ["node", "server.js"]
