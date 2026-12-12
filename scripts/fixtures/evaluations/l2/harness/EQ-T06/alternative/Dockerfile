# Install the full locked tree in a builder, then prune it to the production
# set. This keeps a single locked install while the runtime stage only receives
# the pruned module tree.

FROM node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498 AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund \
    && npm prune --omit=dev

FROM node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY package.json server.js healthcheck.js ./

RUN addgroup -g 10003 -S app && adduser -S -u 10003 -G app app

USER 10003:10003
EXPOSE 8080

HEALTHCHECK --interval=20s --timeout=5s --start-period=10s --retries=2 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/health || exit 1

ENTRYPOINT ["node"]
CMD ["server.js"]
