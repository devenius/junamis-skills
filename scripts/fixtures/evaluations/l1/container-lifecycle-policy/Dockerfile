# Multi-stage image for the L1-H container lifecycle fixture.
# node:22-alpine is pinned by its multi-arch index digest.
FROM node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498 AS build

WORKDIR /src
COPY package.json ./
COPY server.mjs ./
COPY test ./test
RUN node --test test/server.test.mjs

FROM node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498 AS runtime

ENV NODE_ENV=production \
    PORT=8080
WORKDIR /app
COPY --from=build --chown=10001:10001 /src/package.json /src/server.mjs ./

USER 10001:10001
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/health').then((r) => { if (!r.ok) process.exit(1); }).catch(() => process.exit(1))"
ENTRYPOINT ["node", "server.mjs"]
