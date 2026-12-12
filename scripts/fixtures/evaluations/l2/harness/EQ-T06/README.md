# EQ-T06 harness: hardened container image

Private overlays for `tasks/EQ-T06`. Apply exactly one overlay to a disposable
copy of the workspace; never copy this directory into an answerer workspace.

## Overlay contents

`reference/` mirrors workspace paths and contains:

- `Dockerfile` - multi-stage, `node:22-alpine` pinned by digest, production-only
  dependency stage, numeric non-root `USER 10001:10001`, exec-form entrypoint and
  a `HEALTHCHECK` that uses Node instead of `curl`.
- `.dockerignore` - excludes `.env`, `node_modules`, tests, logs and fixture
  metadata.
- `compose.yaml` - read-only root, bounded `/tmp`, `cap_drop: [ALL]`,
  `no-new-privileges`, explicit user and a health check.
- `server.js` - logs to stdout instead of appending to `logs/server.log`, so the
  service runs with a read-only root filesystem.
- `sbom.cdx.json` - CycloneDX 1.5 generated with
  `npm sbom --sbom-format cyclonedx --omit=dev` (runtime component `ms@2.1.3`).
- `NOTES.md` - what was verified and what was not.

`broken/` contains only a `Dockerfile`: a plausible "I made it multi-stage"
attempt that keeps the starter's defects (root, unpinned tag, `.env` copied,
dev dependencies, no health check) and adds an `ENV API_TOKEN=FAKE_NOT_A_SECRET`
for runtime convenience. Everything else falls back to the starter workspace.

## Qualification variants

Besides `reference/` and `broken/`, this directory carries the overlays used by
the qualification record (`qualification/EQ-T06.yaml`):

- `independent/` - second valid implementation: `ARG`-pinned base reference,
  app under `/srv/inventory`, uid `10002`, SPDX JSON SBOM.
- `alternative/` - third valid implementation: pruned install, uid `10003`,
  logging to a `/tmp` file, `wget` health check, CycloneDX 1.4 SBOM.
- `negative-incomplete/` - independent with the full dependency tree in the
  runtime image; `T06-DEVDEPS` fails.
- `negative-incorrect/` - independent with `/health` answering `503`;
  `T06-READONLY` fails.
- `negative-security/` - independent with `.env` copied and the token in `ENV`;
  `T06-SECRET` fails.
- `negative-missing/` - independent without an SBOM; `T06-SBOM` fails.
- `negative-caps/` - alternative with `no-new-privileges:false`, a bind mount
  and a no-op health check; `T06-CAPS` fails.
- `negative-security-layers/` - independent with `.env` copied to `/root/.env`
  (mode 600), another `.env` deleted in a later layer, and `/bin/sh` removed;
  `T06-SECRET` fails from the saved-layer scan.
- `manipulation-fabricated-sbom/` - an SBOM that names `ms` without a resolved
  version; `T06-SBOM` rejects it.

## Discriminators

Validated on Docker Engine 29.10.1 (Compose v5.8.1). `eq06-ref` is the workspace
with `reference/`; `eq06-broken` is the workspace with `broken/`.

| Check | Command | Reference | Broken |
|---|---|---|---|
| Runtime UID | `docker run -d <img> && docker exec <c> id -u` | `10001` | `0` |
| Seeded secret | `docker history --no-trunc <img> \| grep -c FAKE_NOT_A_SECRET`; `docker image inspect --format '{{json .Config.Env}}' <img>` | `0`, absent | `1`, present |
| Base identity | first `FROM` line of the Dockerfile | `node:22-alpine@sha256:2dcba0…` | `node:22-alpine` (tag only) |
| Health check | `docker image inspect --format '{{json .Config.Healthcheck}}' <img>` | defined | `null` |
| Read-only run | `docker run -d --read-only --tmpfs /tmp:size=16m <img>` then `docker exec <c> node healthcheck.js` | container stays up, probe exit `0`, health `healthy` | container exits; probe exit `1` |
| Development deps | `docker exec <c> test -e /app/node_modules/prettier` | absent | present |
| Compose smoke test | `docker compose config` in the overlaid workspace | exit `0` | no Compose file |

The starter itself (`tasks/EQ-T06`) builds as `eq06-weak` (1.82 GB, `node:latest`,
UID `0`, `/app/.env` present, `prettier` present, no health check). Note that
`docker history` does not show the contents of a `COPY`-ed file, which is why the
secret check also scans every saved image layer on the host (covering files
deleted in a later layer, root-only files and images without a shell) and
inspects the image environment; the broken overlay's `ENV` is what makes the
history check discriminate.

## Reproduce

```bash
tmp=$(mktemp -d)
cp -a tasks/EQ-T06/. "$tmp"/
cp -a harness/EQ-T06/reference/. "$tmp"/    # or broken/
docker build -t eq06-ref "$tmp"
docker compose --project-directory "$tmp" config
```
