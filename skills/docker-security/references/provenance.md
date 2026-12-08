# Image trust, provenance and pull policy

## When to load this reference

Load when you must decide whether an image is the one that was reviewed and built, define a registry pull policy, verify a signature or attestation, or explain what a scan does and does not prove. The deliverable is a verified digest with a recorded verification identity and a defined failure behaviour — not a green scanner badge.

## Evidence layers

| Evidence | What it establishes | What it does not establish |
|---|---|---|
| Tag | A human-readable pointer in a repository | Immutability, build source or content identity |
| Digest | The exact content addressed by the registry | Who built it, whether it is safe or whether it was reviewed |
| Signature | A named identity signed a specific digest or attestation | That the image is free of vulnerabilities or malicious code |
| Provenance attestation | Builder, source, parameters, materials and subject digest | That the source is correct or the builder is fully trusted |
| SBOM | Components and relationships in the artefact | That a component is reachable, exploitable or safe |
| Vulnerability scan | Known matches against the scanner's data at scan time | Zero-days, unknown packages, configuration risk or runtime exposure |

Use them together. A digest without provenance answers "is this the same bytes?" but not "should I trust these bytes?". A signature without a verification gate is documentation.

## Pin the digest

```text
registry.example.com/team/service@sha256:<digest>
```

- Deploy by digest, or by a tag that the registry enforces as immutable and that resolves to the reviewed digest. Record the digest in the deployment record.
- A tag can be moved by a publisher or an attacker with push rights. Re-pulling `latest` or a mutable release tag is a new, unreviewed artefact even when the name is unchanged.
- Verify at the point of promotion or deployment that the running digest equals the promoted digest. A successful pull is not that check.
- Keep the previous digest and its configuration for rollback.

## Pull policy

| `--pull` value | Behaviour | Use |
|---|---|---|
| `missing` (default) | Pull only if the image is absent from the local cache | Offline and locally built images; weak freshness guarantee |
| `always` | Pull before every create | Environments that must follow the registry; pair with digest pinning |
| `never` | Fail if the image is absent locally | Air-gapped or pre-seeded hosts; requires an explicit seeding process |

Pull policy is not an integrity control by itself. `always` can fetch a moved tag; `never` can run a stale image. Combine the policy with a digest and a registry that restricts who can push.

## Registry trust checklist

- [ ] Registry connection uses TLS; the client trusts the correct CA and does not disable verification.
- [ ] Credentials come from a credential store or helper, not a plaintext value in a Compose file, image or shell history.
- [ ] Push rights are limited to the release identity; developers cannot overwrite a production tag.
- [ ] Tag immutability is enabled where the registry supports it; otherwise digests are mandatory.
- [ ] Private namespaces cannot be resolved from a public registry, and the pull path does not silently fall back to a mirror.
- [ ] A mirror or proxy is authenticated, pinned and treated as a supply-chain dependency.
- [ ] Registry audit logs are retained and alert on unexpected pushes, deletes or tag moves.
- [ ] Image retention keeps the rollback digest and its evidence for the audit window.

## Signature and attestation verification

| Approach | Identity to verify | Failure mode to design for |
|---|---|---|
| Key-based signing | The expected public key and key owner | Key theft, lost key, no revocation path |
| Keyless signing | Workload or human identity, issuer, certificate validity at signing time and transparency-log inclusion | Identity provider outage or an unexpected identity |
| Registry-native signing | The registry or cloud identity and its policy semantics | Lock-in and inconsistent verification across registries |

A verification gate must compare the signature and attestation to policy, not merely check that a signature exists. At minimum:

1. The subject digest equals the digest being promoted.
2. The signing identity and issuer are on the allowlist.
3. The builder and source repository or commit match the expected pipeline.
4. The predicate type is one the policy understands.
5. A mismatched or unsigned artefact is denied, or admitted only under a recorded, time-boxed exception with an owner.

## Docker Content Trust in 2026

Docker Content Trust is being retired. Docker's documentation states that the Notary v1 service at `notary.docker.io` shuts down on 2026-12-08. Do not design a new control around DCT, and do not assume an existing DCT gate still resolves after that date. Check whether the project has migrated to a registry-native or Sigstore-style mechanism and whether verification still runs.

Even while DCT is available, note its shape: it signs tags, and a pull by explicit digest succeeds when the content exists. That is not a substitute for comparing the deployed digest and the attestation policy.

## Build attestations

- BuildKit attaches provenance and SBOM attestations to the image index. Provenance at `mode=min` is added by default; SBOM is opt-in with `--sbom=true`; `--provenance=mode=max` records more detail.
- Attestations use the in-toto format and are stored as manifests, so a registry consumer can inspect them without pulling every layer.
- With the `docker` driver, attestations require the containerd image store. The `docker-container`, `kubernetes` and `remote` drivers support them; confirm the builder actually used.
- Pushing with `--push` retains attestations. `--load` into the daemon requires the same image-store support; with a classic image store the attestation-bearing index cannot be loaded.
- Verify which attestations exist before claiming provenance. A build that opted out (`--provenance=false --sbom=false`) has none.

## Signed is not safe

- A signature answers "who signed this digest?". It does not answer "is this component vulnerable?", "is the application configured safely?" or "is the behaviour malicious?".
- An SBOM describes what the builder or scanner found. Generated code, vendored binaries, OS packages and layer contents can be missing; state the completeness.
- A scan is a point-in-time match against a database. It can miss an unknown vulnerability, a reachable-but-unreported path and a configuration weakness. Do not convert "no findings" into "no risk".
- An official or verified publisher mark is a namespace claim, not a security review.
- A clean scan does not justify widening privileges. Keep the runtime controls in `runtime-hardening.md`.

## Failure behaviour

Define this before enabling the gate:

| Situation | Recommended default | Exception |
|---|---|---|
| Digest mismatch | Deny promotion and stop the rollout | None; this is an integrity failure |
| Signature missing | Deny, or hold for review | Owner-approved, time-boxed, recorded |
| Unexpected signer | Deny and alert | None until the identity is explained |
| Provenance builder mismatch | Deny | Security review with the exact artefact recorded |
| Scan has a critical finding | Block or require an exposure decision | Owner, compensating control and expiry |
| Registry unavailable | Fail closed for a new artefact; keep the last verified digest running | Documented offline procedure |

An exception must name the artefact digest, the failed check, the owner, the compensating control and the expiry. "Temporarily disabled verification" with no record is an unreviewed trust change.

## Verification record

- Image reference by digest, registry and repository.
- Signature mechanism, verified identity and issuer; the command or gate that performed it.
- Attestation digest and predicate type; builder, source commit and subject digest.
- SBOM availability and generation point; scan tool, database date and result summary.
- Pull policy and registry trust settings in force.
- Every check that was not run and the reason.
- The previous digest retained for rollback.

## Sources

- Docker, *Build attestations* — provenance and SBOM attestations, default modes, in-toto storage and image-store requirements. <https://docs.docker.com/build/attestations/> — accessed 2026-12-08.
- Docker, *Content trust in Docker* — signing model, tag semantics, digest pulls and the Notary v1 retirement with the 2026-12-08 shutdown date. <https://docs.docker.com/engine/security/trust/> — accessed 2026-12-08.
- Docker, *docker login* — credential stores, helpers and non-interactive authentication. <https://docs.docker.com/reference/cli/docker/login/> — accessed 2026-12-08.
- Docker, *docker container run* — `--pull` values `missing`, `always`, `never` and their defaults. <https://docs.docker.com/reference/cli/docker/container/run/> — accessed 2026-12-08.
- Docker, *Docker Engine security* — image extraction, content-addressed storage and daemon trust. <https://docs.docker.com/engine/security/> — accessed 2026-12-08.
