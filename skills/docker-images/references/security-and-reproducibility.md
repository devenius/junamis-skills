# Image security and reproducibility

## When to load this reference

Load when the question is whether an image is safe to ship and possible to reproduce: secrets in layers, the runtime user, digest pinning, deterministic inputs, provenance and scan evidence. Load before a release, a base-image change or a "why did the image change?" investigation.

## Secret exclusion

| Mechanism | Persists in image? | Use |
|---|---|---|
| `ARG` value | Visible in history and potentially provenance | Non-secret build metadata only |
| `ENV` value | Yes, in image config and layers | Non-secret runtime defaults only |
| `COPY .env` | Yes, in a layer even if deleted later | Never |
| `RUN export SECRET=...` | May remain in layer metadata or shell history | Never |
| `RUN --mount=type=secret` | No, mounted for the instruction only | Build-time credentials |
| Runtime file or environment injection | Not in the image | Runtime secrets |

A later layer that deletes a file does not remove the earlier layer. If a credential entered any layer, treat it as disclosed: revoke and rotate first, rebuild from a clean context, then verify history and any published artifact. Deleting the repository file is not remediation.

## Runtime user

| Check | Expected | If wrong |
|---|---|---|
| `docker image inspect` user | Numeric non-root UID/GID | Set `USER` explicitly |
| `id` inside the container | Same UID/GID as the contract | Fix `USER`, ownership or entrypoint |
| Application files | Readable by the runtime user | Adjust `COPY --chown` and modes |
| Writable paths | Only those the application needs | Create and own them before `USER` |
| Port binding | Above the host's unprivileged threshold, or a documented capability | Avoid granting `CAP_NET_BIND_SERVICE` unless required |
| `/etc/passwd` entry | Exists only if the application needs it | Add a system user or document the numeric-only approach |

A name-only user can resolve to a different UID across base-image updates. Use a numeric UID/GID and record it.

## Digest pinning

| Reference | Effect | Review burden |
|---|---|---|
| `image:latest` | Moves on every pull | Highest; never a deploy identity |
| `image:1.4` | Moves within the minor line | Moderate; changes are not tied to a source diff |
| `image:1.4.2` | Usually stable, still mutable | Low, but not guaranteed |
| `image:1.4.2@sha256:...` | Content-addressed | Digest update must be deliberate |

Pinning freezes the exact content, including vulnerabilities. Pair it with a scheduled rebuild and a documented digest-update path. For multi-platform images, record the index digest and the platform manifest digest that ran.

## Deterministic inputs

| Input | Risk | Control |
|---|---|---|
| Base image | Tag moved or upstream rebuild | Pin digest |
| OS packages | Repository changes, unpinned versions | Lock or pin, record resolved versions |
| Language dependencies | Lockfile missing or ignored | Commit and honour the lockfile |
| Build arguments | Different values produce different output | Record non-secret values |
| Network fetches | Remote content changes or disappears | Vendor, checksum or pin by digest |
| Timestamps and build metadata | Image digest changes without functional change | Use supported reproducibility settings where needed |
| Toolchain | Builder version changes output | Pin the builder image or version |
| Architecture | Different base or binary per platform | Build and test each target |

Functional reproducibility means the same behaviour from the same inputs. Bit-identical reproducibility is a stronger claim and requires a controlled build environment and a second clean build for evidence.

## Provenance and SBOM

- Provenance records how the image was built; SBOM records what it contains or consumed.
- BuildKit can attach both as attestations to an image index. Driver and image-store support determine whether this works in the current setup.
- An attestation is evidence for a policy decision, not the decision itself. Someone must verify the signer, builder identity and policy at deploy time.
- A signed image can still contain a vulnerable or malicious dependency. Signing and scanning answer different questions.
- A scan reflects the vulnerability database and configuration at scan time. Record the scanner, database date, scope and severity policy; do not present a count without context.

## Verification sequence

1. **Build** for the target platform with the project's builder.
2. **Inspect** user, entrypoint, architecture, labels, exposed ports and health check.
3. **Run** as configured and check `id`, writable paths and listening ports.
4. **Stop** with the runtime signal and measure graceful exit.
5. **History** for build steps, credentials and unexpected additions.
6. **Scan** the final image and record the result and exceptions.
7. **Compare** the digest with the reviewed artifact and the deployed artifact.
8. **Rebuild** from a clean cache or second builder when reproducibility is claimed.

## Review checklist

- [ ] Base image is from a trusted publisher and pinned by digest.
- [ ] Every stage has a named purpose and the final stage contains only runtime needs.
- [ ] No credential appears in `ARG`, `ENV`, copied files or history.
- [ ] Package caches and build tools are absent from the final stage.
- [ ] Runtime user is numeric, non-root and verified with `id`.
- [ ] Entrypoint is exec-form and stop behaviour was tested.
- [ ] The final stage runs on the target architecture.
- [ ] Scan, provenance and SBOM evidence is recorded or explicitly missing.
- [ ] The digest is recorded and the update path is documented.
- [ ] No push, shared-tag overwrite or registry policy change happened without approval.

## Sources

- Docker, *Dockerfile reference* — `ARG` visibility, secret mounts, `USER`, entrypoint and health check. https://docs.docker.com/reference/dockerfile/ — opened 2026-12-08.
- Docker, *Building best practices* — digest pinning, rebuild cadence, base choice and non-root user. https://docs.docker.com/build/building/best-practices/ — opened 2026-12-08.
- Docker, *Build attestations* — SBOM, provenance, image index, driver and image-store support. https://docs.docker.com/build/attestations/ — opened 2026-12-08.
- Docker, *Docker Engine security* — capability and user-namespace context. https://docs.docker.com/engine/security/ — opened 2026-12-08.
- OCI, *Image Format Specification* — content-addressed image and config model. https://github.com/opencontainers/image-spec — opened 2026-12-08.
