# syntax=docker/dockerfile:1
# Build from the repo root: docker build -f apps/api/Dockerfile .
FROM node:24-bookworm-slim AS build
WORKDIR /workspace
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN npm install -g pnpm@12.18.0 && pnpm config set store-dir /pnpm/store
# Copy only the package manifests first so the install layer stays cached when the source changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
RUN --mount=type=cache,id=flygolf-pnpm,target=/pnpm/store,sharing=locked \
    pnpm install --frozen-lockfile --filter @flygolf/api...
COPY apps/api apps/api
RUN pnpm --filter @flygolf/api build \
 && pnpm --filter @flygolf/api deploy --prod --legacy /out \
 && cp -r apps/api/dist apps/api/migrations apps/api/scripts /out/

FROM node:24-bookworm-slim
ENV NODE_ENV=production PORT=3333
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 3333
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --start-interval=2s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3333)+'/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
# Run migrations before start: docker run ... node scripts/migrate.mjs
CMD ["node", "dist/main.js"]
