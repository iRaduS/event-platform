# syntax=docker/dockerfile:1
# Build context: the repository root. Builds contracts, web and api, then ships only
# the api's production dependencies and the built web app on a slim runtime.

# Pinned by the multi-platform index digest: the same image on amd64 and arm64.
FROM node:26-alpine@sha256:0b8e30cad39525bc7475b098af04fae90f37a981945a51bc129288087ec9129f AS base
# npm 12 blocks install scripts by default; pnpm's links its native binary.
RUN npm install --global --allow-scripts=pnpm pnpm@12.25.1
WORKDIR /repo

FROM base AS build
# Manifests first, so the dependency layer is reused until a manifest or the lockfile changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/contracts/package.json packages/contracts/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store \
    pnpm install --frozen-lockfile --store-dir /pnpm-store
COPY tsconfig.base.json ./
# The web bundles the seed facts and demo data; the api ships them for the seed and the
# platform theme. sessions.jsonl is for training only.
COPY data/seed_facts.json data/
COPY data/generated/*.json data/generated/
COPY packages/contracts packages/contracts
COPY apps/web apps/web
COPY apps/api apps/api
RUN pnpm --filter @eps/contracts build \
 && pnpm --filter @eps/web build \
 && pnpm --filter @eps/api build
# COPY keeps the build context's modes (an archive unpacked under umask 077 gives 600) and the
# runtime copies these as root, so make them readable for the node user here, in the build
# stage: a chmod in the runtime stage would add a second copy of node_modules.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store \
    pnpm --filter @eps/api deploy --prod --store-dir /pnpm-store /out \
 && cp -R apps/web/dist /out/public \
 && chmod -R a+rX /out /repo/data

FROM node:26-alpine@sha256:0b8e30cad39525bc7475b098af04fae90f37a981945a51bc129288087ec9129f AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    WEB_DIST_DIR=/app/public \
    DATA_DIR=/app/data
WORKDIR /app
# Owned by root, so the app cannot rewrite its own code or data; npm is not needed to run it.
COPY --from=build /out ./
COPY --from=build /repo/data ./data
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
