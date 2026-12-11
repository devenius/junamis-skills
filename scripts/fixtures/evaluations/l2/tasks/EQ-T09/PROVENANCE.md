# EQ-T09 provenance: single-host production deployment and disaster recovery

- **Task ID and title:** EQ-T09, single-host production deployment and disaster
  recovery.
- **Author role and date:** L2 fixture author (B2a), 2026-12-10.
- **Source:** B2a engineering task specification for EQ-T09: `03-engineering-task-corpus.md`,
  plus the first-party skills `production-architecture`,
  `production-architecture-single-host`, `production-architecture-private-access`,
  `production-architecture-data-observability`, `self-hosting`,
  `reliability-disaster-recovery`, `reliability-rollback`, `docker-compose` and
  `observability`. No external skill content was read or copied.
- **Generator:** authored by hand for this repository. No committed generator
  script; the fixture is the artifact.

## Synthetic data

All data is synthetic: `shop`, `sku_tshirt`, `sku_mug`, `ord_*`, and fake
secrets such as `FAKE_NOT_A_SECRET`. There is no customer, payment or personal
data.

## Toolchain used for validation

- Node.js v26.14.0.
- Docker Engine 29.10.1 and Docker Compose v5.8.1.
- `postgres:17-alpine` and `redis:7-alpine` pulled locally; the reference pins
  their manifest digests observed on 2026-12-10:
  - `postgres@sha256:cc4e2396139bef278ab10859a6c70354cdf388d845381a01ca0aadce12f104c0`
  - `redis@sha256:7f7d30b7fdd09467bac58198a1f166dd69789d348d4fe859cccb20e0cf287fbe`
- `node:22-alpine` is the local base image for the synthetic app image.

## Commands run

- `docker compose config` on the starter, reference and broken rendered models.
- A provisional local drill during authoring (boot, verify, backup, restore,
  rollback, teardown). Its scripts belong to B2b and are not committed here, so
  the result is not reproducible from this PR and is not claimed as acceptance
  evidence.

## Secret scan

Command run from the repository root:

```bash
node scripts/check-secrets.mjs
```

Result: `secrets: ok` (see the final report for the exact run). The only secret
values in the fixture are clearly fake placeholders in `.env.example`; setup
copies them to an untracked `.env`.

## PII statement

No real personal data. All names, products, orders and credentials are
synthetic. Logs do not include secrets.

## Known limitations

- The second VPS is represented by `OFFSITE_DIR` (a directory), not a remote
  host over SSH; the backup drill is local-process, not cross-host.
- No TLS, DNS or real domain: the proxy is plain HTTP on port 8080.
- PostgreSQL uses `md5` host authentication with a synthetic password inside a
  private Docker network; a production deployment should use SCRAM and a real
  secret manager.
- Host firewall and VPS provisioning are out of scope; exposure is checked at
  the Compose port-binding level.
- The restore drill runs on the same host and Docker daemon; it proves the
  procedure, not survival of host loss.
- The rollback drill re-tags the current image as the previous version; it
  proves the command path, not schema compatibility of two real releases.
- Application containers are synthetic stand-ins for a Next.js storefront and
  API, not the product described in the corpus card.
