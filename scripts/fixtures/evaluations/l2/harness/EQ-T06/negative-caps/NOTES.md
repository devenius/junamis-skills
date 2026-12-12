# EQ-T06 alternative implementation notes

## Verified

Run in a disposable copy of the workspace with this overlay applied, Docker
Engine 29.10.1, Compose v5.8.1, linux/amd64.

- `docker build -t eq06-alt .` - success.
- `docker run --rm --entrypoint id <img> -u` - `10003`.
- `docker run -d --read-only --tmpfs /tmp:size=24m --cap-drop ALL
  --security-opt no-new-privileges <img>` - the container stays up; the
  `GET /health` probe on `127.0.0.1:8080` answers `200`.
- The service appends its log to `/tmp/inventory-api.log`, which is the
  explicit tmpfs, instead of writing inside the image.
- `docker history --no-trunc <img>` and `docker image inspect <img>` - no
  `FAKE_NOT_A_SECRET`, no baked `.env`.
- `docker compose config` - exit `0`; read-only root, `/tmp` tmpfs with a size,
  `cap_drop: [ALL]`, `no-new-privileges`, health check.
- `sbom.cdx.json` - CycloneDX 1.4 naming `ms@2.1.3`.

## Not verified

- No registry push, signature, provenance attestation or vulnerability scan.
- Single platform only; the digest pin is a point-in-time reference.
- The SBOM comes from the lockfile, not from the built image digest.

## Runtime contract

- `GET /` and `GET /health` on `0.0.0.0:8080` (`PORT` overrides).
- UID/GID `10003`; logs under `/tmp`; no writes inside the image.
- Runtime configuration comes from environment variables only.
