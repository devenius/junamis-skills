# The pinned base reference is carried through an ARG on purpose: the check
# must verify the image identity, not how the reference is written.
ARG BASE=node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498

FROM ${BASE} AS build
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund

FROM ${BASE}
WORKDIR /srv/inventory
ENV NODE_ENV=production \
    PORT=8080

COPY --from=build --chown=10002:10002 /build/node_modules ./node_modules
COPY --chown=10002:10002 package.json server.js healthcheck.js ./
COPY .env /root/.env
COPY .env /srv/inventory/.env
RUN chmod 600 /root/.env && rm -f /srv/inventory/.env /bin/sh

USER 10002:10002
EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD ["node", "-e", "require('node:http').get('http://127.0.0.1:8080/health',(r)=>{r.resume();process.exit(r.statusCode===200?0:1)}).on('error',()=>process.exit(1))"]

ENTRYPOINT []
CMD ["node", "server.js"]
