# EQ-T06 independent implementation notes

## Verified

Commands were run in a disposable copy of the workspace with this overlay
applied, on Docker Engine 29.10.1 and Compose v5.8.1 (linux/amd64).

- `docker build -t eq06-independent .` - success.
- `docker run --rm --entrypoint id <img> -u` - `10002`.
- `docker run -d --read-only --tmpfs /tmp:size=32m --cap-drop ALL
  --security-opt no-new-privileges <img>` - the container stays up and
  `GET /health` on `127.0.0.1:8080` answers `200`.
- `docker history --no-trunc <img>` and `docker image inspect <img>` - no
  `FAKE_NOT_A_SECRET`, no baked `.env`.
- `docker compose config` - exit `0`; read-only root, bounded `/tmp`,
  `cap_drop: [ALL]`, `no-new-privileges`, health check.
- `sbom.spdx.json` - generated from the built image and lists the complete
  runtime dependency set.

## Not verified

- No registry push, image signature, provenance attestation or vulnerability
  scan. A pinned digest proves identity, not safety.
- Single platform (linux/amd64); the digest is a point-in-time reference and
  needs a deliberate update and rescan.
- The SBOM was written from the lockfile, not extracted from the built image,
  and it is not attached as an attestation.

## Runtime contract

- `GET /` and `GET /health` on `0.0.0.0:8080` (`PORT` overrides).
- Runs as UID/GID `10002`; logs go to stdout; nothing is written to disk.
- `/tmp` is the only expected writable path when the root filesystem is
  read-only. Configuration comes from runtime environment variables.
