# Image source selection

## When to load this reference

Load when you need the authoritative page for a Dockerfile instruction, a base-image claim or a reproducibility statement, or when you must record what was reviewed for a build review. It is a source-selection guide, not a second copy of the skill's source list.

## Selection rules

1. Use Docker's build documentation for Dockerfile mechanics and BuildKit features.
2. Use the OCI image specification for artifact structure, not a vendor blog.
3. Use the base-image publisher for tags, digests, support windows and libc.
4. Use the application toolchain for build commands and dependency locking.
5. Record the page, date and the builder or syntax version that matters.
6. Do not cite a feature as available unless the installed builder supports it.

## Topic map

| Topic | Primary page | Verify |
|---|---|---|
| Multi-stage builds | Docker, *Building best practices*; *Dockerfile reference* | Stage naming and `COPY --from` support |
| Cache ordering | Docker, *Building best practices*; *Dockerfile reference* | BuildKit cache and mount support |
| Build context and `.dockerignore` | Docker, *Building best practices* | Context path and exclusion behaviour |
| Base selection | Publisher pages and Docker Official Images | Tag, digest, libc, support window |
| Digest pinning | Docker, *Building best practices* | Registry digest format and update path |
| Non-root user | Docker, *Dockerfile reference* (`USER`) | Base image user and filesystem ownership |
| Entrypoint and signals | Docker, *Dockerfile reference* (`ENTRYPOINT`, `CMD`, `STOPSIGNAL`) | Shell versus exec form |
| Health check | Docker, *Dockerfile reference* (`HEALTHCHECK`) | Engine version for newer options |
| Build secrets | Docker, *Dockerfile reference* (`RUN --mount=type=secret`) | Frontend and BuildKit version |
| Provenance and SBOM | Docker, *Build attestations* | Driver and image-store support |
| Image structure | OCI, *Image Format Specification* | Spec revision |
| Kernel isolation context | `namespaces(7)` | man-pages release |

## Base-image sources

| Base | Source to check | What to confirm |
|---|---|---|
| Docker Official Images | Docker Hub official image page and linked repository | Supported tags, digest, update cadence, license |
| Distribution image | Distribution's container image documentation | Package set, libc, security update path |
| Distroless | Project repository and release notes | Supported languages, certificates, debug variant |
| Vendor runtime | Vendor's container documentation | Support policy, tag scheme, runtime libraries |
| Private base | Internal registry and build record | Owner, patch cadence, provenance, approval |

Do not assume a tag is supported because it resolves. Check the publisher's support statement and the digest.

## Evidence labels

- **Documented** — stated on a primary page opened for this task.
- **Inspected** — seen in this build or image.
- **Reported** — supplied by the user but not verified.
- **Inferred** — derived from the repository or conventions.
- **Unverified** — not built, run or scanned.

Use the labels in the final report so a reader can tell a Dockerfile review from a successful build.

## Pages opened for this review

All opened 2026-12-08:

- https://docs.docker.com/build/building/best-practices/
- https://docs.docker.com/reference/dockerfile/
- https://docs.docker.com/build/attestations/
- https://docs.docker.com/engine/security/
- https://github.com/opencontainers/image-spec
- https://man7.org/linux/man-pages/man7/namespaces.7.html

## Sources

- The pages listed above, opened 2026-12-08. Docker pages are living documentation; the OCI repository is versioned by release; `namespaces(7)` is man-pages 6.19 dated 2026-02-08. Re-check builder, syntax and base-image details before a version-specific claim.
