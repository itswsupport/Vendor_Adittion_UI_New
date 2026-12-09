# VAS UI — multi-stage build. Same shape as the AMS UI image (deps -> builder -> runner on
# node:20-alpine). next.config.mjs sets `output: "standalone"`, so the runner ships only
# .next/standalone (server.js plus the node_modules it traced) and runs `node server.js`.

FROM node:20-alpine AS deps
WORKDIR /app

# libc6-compat: some prebuilt native modules (e.g. the SWC binary) expect glibc symbols.
RUN apk add --no-cache libc6-compat

COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps --no-audit --no-fund

# ---------------------------------------------------------------------------------------
FROM node:20-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS="--max-old-space-size=2048"

# Every value below is consumed by `npm run build`: NEXT_PUBLIC_* are inlined into the client
# bundle, and BACKEND_URL is frozen into the rewrite in .next/routes-manifest.json. None of them
# can be changed later with `docker run -e` — a new value is a rebuild.

# The app lives under /vas (basePath in next.config.mjs) — the two must match.
ARG NEXT_PUBLIC_BASE_PATH=/vas
ENV NEXT_PUBLIC_BASE_PATH=${NEXT_PUBLIC_BASE_PATH}

# Where the browser sends API calls. Relative and same-origin on purpose: the rewrite in
# next.config.mjs proxies /vas/api/* to the backend, so the browser only ever talks to this
# container and the backend port never has to be open. Matches src/config/api.js.
ARG NEXT_PUBLIC_API_BASE_URL=/vas/api
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}

# The Spring backend as seen from INSIDE this container: container name + the port inside that
# container (server.port=8094). The rewrite adds the backend's /vendor context path:
#   browser /vas/api/employees/  ->  http://vas-backend:8094/vendor/employees/
# Never "localhost" — inside this container that is the Next server itself.
ARG BACKEND_URL=http://vas-backend:8094
ENV BACKEND_URL=${BACKEND_URL}

# "local" = the app's own /vas/Login page; "portal" = handed off from the REPL portal
# (src/config/auth.js defaults to "portal" when this is empty).
ARG NEXT_PUBLIC_LOGIN_MODE=local
ENV NEXT_PUBLIC_LOGIN_MODE=${NEXT_PUBLIC_LOGIN_MODE}
ARG NEXT_PUBLIC_PORTAL_DASHBOARD_URL=
ENV NEXT_PUBLIC_PORTAL_DASHBOARD_URL=${NEXT_PUBLIC_PORTAL_DASHBOARD_URL}

RUN npm run build

# ---------------------------------------------------------------------------------------
FROM node:20-alpine AS runner

LABEL maintainer="ruchatest4@gmail.com"
LABEL description="VAS (Vendor Addition System) UI Application"
LABEL version="1.0"

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# The standalone server, then the two folders it does not copy for itself: the static chunks
# and public/ (logos, help manual, Vendor_Manual.pdf). Owned by nextjs because the server
# writes .next/cache at runtime.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# No BACKEND_URL here: the proxy destination is already frozen into the build above.

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# /vas/Login/ with the base path and the trailing slash: next.config.mjs sets basePath "/vas"
# and trailingSlash: true, so /vas/Login is a 308 and only /vas/Login/ answers 200.
# busybox wget, which alpine already carries.
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
  CMD wget --spider -q http://localhost:3000/vas/Login/ || exit 1

CMD ["node", "server.js"]
