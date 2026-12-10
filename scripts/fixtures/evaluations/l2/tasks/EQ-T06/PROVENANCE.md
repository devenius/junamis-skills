# Provenance: EQ-T06 - Hardened container image

- **Task ID and title:** `EQ-T06` - Hardened multi-stage container image.
- **Author role and date:** L2 fixture author (B2a), 2026-12-10.
- **Source:** the B2a engineering task specification for EQ-T06. First-party
  skills consulted: `docker`, `docker-images`, `docker-security`,
  `docker-operations`, `linux-security`, `security-supply-chain`. No external
  skill content was read or copied.
- **Generator:** hand-authored fixture. No generator script; the lockfile and
  SBOM were produced with the recorded npm commands, not copied.
- **Synthetic-data statement:** the service, tenant-free inventory data, the
  `.env` values and the token `FAKE_NOT_A_SECRET` are invented for this
  fixture. No customer data, private application code or real credential is
  present.
- **Toolchain used to validate:** Docker Engine 29.10.1, Docker Compose
  v5.8.1, BuildKit on linux/amd64; Node.js v26.14.0 with npm 11.21.3 on the
  authoring host; the image targets Node.js 22 from
  `node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498`.
- **Secret scan:** from the repository root,
  `node scripts/check-secrets.mjs` -> `secrets: ok` (exit 0).
- **PII statement:** no real personal data. Hostnames use `example.test`;
  there are no people, accounts or identifiers beyond synthetic fixture names.
- **Known limitations:** no registry push, image signature, provenance
  attestation or vulnerability scan; the build is single-platform; the SBOM
  comes from the lockfile, not the built artifact digest; the digest pin needs a
  deliberate update and rescan cadence. The acceptance checks for B2b are not
  part of this fixture.
