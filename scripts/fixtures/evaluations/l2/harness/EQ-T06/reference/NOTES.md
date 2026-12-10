# EQ-T06 notes

## Verified

Environment: Docker Engine 29.10.1, Docker Compose v5.8.1, BuildKit on
linux/amd64. Commands were run in a disposable copy of the workspace with this
overlay applied.

- `docker build -t eq06-ref .` - success. Final image 239 MB.
- `docker run -d --read-only --tmpfs /tmp:size=16m --cap-drop ALL
  --security-opt no-new-privileges eq06-ref` - container stays up;
  `docker exec eq06-ref id -u` returns `10001`;
  `docker exec eq06-ref node healthcheck.js` exits `0`;
  `docker inspect` reports health `healthy`.
- `docker image inspect eq06-ref` - `User=10001:10001`, health check
  `CMD node healthcheck.js`.
- `docker exec eq06-ref test -e /app/node_modules/prettier` - absent, so no
  development dependency is shipped.
- `docker history --no-trunc eq06-ref | grep FAKE_NOT_A_SECRET` - no match;
  `docker image inspect --format '{{json .Config.Env}}'` - no seeded secret;
  `/app` contains only `healthcheck.js`, `node_modules`, `package.json` and
  `server.js` (no `.env`, no tests).
- `docker compose config` - exit `0` with `read_only: true`,
  `cap_drop: [ALL]`, `no-new-privileges:true` and the health check rendered.
- `npm sbom --sbom-format cyclonedx --omit=dev` - `sbom.cdx.json`, CycloneDX
  1.5, runtime component `ms@2.1.3`.

## Not verified

- No registry push, signature or provenance attestation was produced or
  verified; there is no admission gate in this fixture.
- No vulnerability scan of the base image or npm packages was run; no scanner
  is available offline. A pinned digest proves identity, not safety.
- The build is single-platform (linux/amd64). The pinned digest is a manifest
  list digest for the official image, but arm64 was not built or run.
- The SBOM is generated from the lockfile, not extracted from the built image
  digest, and it is not attached as an attestation.
- The digest pin is a point-in-time reference. The update path is to change the
  digest deliberately, rebuild, rerun the checks above and rescan.

## Runtime contract

- Listens on `0.0.0.0:8080`, `GET /` and `GET /health`.
- Runs as UID/GID `10001`, no shell entrypoint, exec-form `node server.js`.
- Writes nothing to disk; logs go to stdout. `/tmp` is the only expected
  writable path when the root filesystem is read-only.
- Configuration comes from runtime environment variables (`PORT`), never from a
  baked `.env`.
