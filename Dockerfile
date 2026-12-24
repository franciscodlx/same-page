# One image: the API and the built web app. The context is the root of the repository.
#   docker build -t same-page .
FROM node:22-bookworm-slim AS base
RUN npm install -g pnpm@12.4.2 && npm cache clean --force
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/core/package.json packages/core/

FROM base AS web
RUN pnpm install --frozen-lockfile --filter "@same-page/web..."
COPY tsconfig.base.json ./
COPY packages/core packages/core
COPY apps/web apps/web
RUN pnpm --filter @same-page/web build

FROM base AS api
RUN pnpm install --frozen-lockfile --prod --filter "@same-page/api..."
COPY packages/core/src packages/core/src
COPY apps/api/src apps/api/src
COPY --from=web /app/apps/web/dist apps/web/dist

FROM node:22-bookworm-slim
ENV NODE_ENV=production PORT=7360 DB_PATH=/data/practice.sqlite
COPY --from=api /app /app
RUN mkdir /data && chown node:node /data
WORKDIR /app/apps/api
USER node
VOLUME ["/data"]
EXPOSE 7360
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:7360/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--import", "tsx", "--disable-warning=ExperimentalWarning", "src/main/server.ts"]
