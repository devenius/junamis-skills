# Sources and edition boundaries

## When to load this reference

Load when you need the exact document, date, version or availability constraint behind a GitHub Actions release statement, or when a claim depends on plan, repository visibility, GitHub Enterprise Server or the installed `gh` version.

## Dated register

| Source | Date / version | Used for | Boundary |
|---|---|---|---|
| GitHub Docs, *Managing environments for deployment* | Living; accessed 2026-12-08 | Reviewers, wait timer, branch rules, environment secrets | Free plan: environments on public repositories; Team/Pro for private |
| GitHub Docs, *OpenID Connect* | Living; accessed 2026-12-08 | OIDC flow and short-lived credentials | Provider support varies |
| GitHub Docs, *OpenID Connect reference* | Living; accessed 2026-12-08 | Claims, subject formats, immutable subjects | Immutable subjects not available on GHES |
| GitHub Docs, *Artifact attestations* | Living; accessed 2026-12-08 | SLSA Build L2, Sigstore, verification purpose | Public repos on current plans; private/internal on Enterprise Cloud; not GHES |
| GitHub Docs, *Using artifact attestations* | Living; accessed 2026-12-08 | `actions/attest`, permissions and `gh attestation verify` | Action major and CLI version matter |
| GitHub Docs, *Immutable releases* | Living; accessed 2026-12-08 | Tag and asset locking, release attestation | Availability depends on repository and organization settings |
| GitHub Docs, *Managing releases* | Living; accessed 2026-12-08 | Draft, tag, assets, publish | UI and CLI paths differ |
| GitHub Docs, *Verifying release integrity* | Living; accessed 2026-12-08 | `gh release verify` and `gh release verify-asset` | Requires a `gh` version that provides the commands |
| `actions/attest` | v4.2.2, published 2026-08-04 | Provenance, SBOM, custom predicates and limits | Action major independent of the platform |
| `actions/checkout` | v7.0.1, published 2026-07-20 | Checkout anchor and recommended `contents: read` | Not a release feature; version anchor only |
| `actions/setup-node` | v7.2.0, published 2026-12-02 | Toolchain anchor for npm release jobs | Verify installed major and cache behavior |
| npm Docs, *Trusted publishing with OIDC* | Living; last edited 2026-10-06; accessed 2026-12-08 | npm OIDC publishing, provenance and limits | npm CLI and Node versions matter; self-hosted runners not supported |
| SLSA, *Build track basics v1.2* | Approved; accessed 2026-12-08 | L1–L3 definitions | Framework, not a GitHub configuration guide |
| NIST SP 800-218, SSDF 1.1 | Final, February 2022; accessed 2026-12-08 | Secure release framing | Voluntary framework |

## Availability rules

1. **Environments:** GitHub Free can configure environments only for public repositories. Team and Pro can configure private-repository environments. An unavailable feature must be recorded, not assumed.
2. **Attestations:** public repositories on current plans; private or internal repositories require GitHub Enterprise Cloud; GHES is not supported.
3. **Immutable releases:** controlled by repository or organization settings; confirm the flag on the actual release.
4. **OIDC:** supported on GitHub.com and GHES where documented; immutable subject claims are not available on GHES.
5. **`gh` commands:** `gh release verify` and `gh release verify-asset` require a CLI version that includes them. Check `gh --version`.
6. **Registry trusted publishing:** support differs by registry, CI provider and runner type. Read the registry's current documentation.
7. **Action majors:** `actions/attest` v4, `actions/checkout` v7, `actions/setup-node` v7 and `actions/upload-artifact` v7 are current anchors, not universal. A pinned SHA may resolve to older behavior.

## Claim checklist

- The document and section were opened for this revision.
- The plan, visibility and edition are known, or the statement is conditional.
- The `gh` and action versions are known, or the statement is conditional.
- The statement does not invent a release field, environment rule, OIDC claim or registry behavior.
- "Verified" means a command ran and succeeded, not that the release looks correct.
- "Immutable" means the release record says so, not that the workflow intended it.

## Source selection

Prefer:

1. The installed platform's official documentation for the detected edition and plan.
2. The action repository at the pinned commit, including `action.yml` and release notes.
3. The registry's own trusted-publishing and provenance documentation.
4. GitHub changelog entries for feature availability and breaking changes.
5. SLSA and NIST SSDF for programme framing, not for GitHub syntax.

Do not cite a marketplace listing, blog or third-party release action as authoritative for a claim, environment rule or registry behavior.

## Sources

- GitHub Docs, *Managing environments for deployment*. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitHub Docs, *OpenID Connect*. https://docs.github.com/en/actions/concepts/security/openid-connect — accessed 2026-12-08.
- GitHub Docs, *OpenID Connect reference*. https://docs.github.com/en/actions/reference/security/oidc — accessed 2026-12-08.
- GitHub Docs, *Artifact attestations*. https://docs.github.com/en/actions/concepts/security/artifact-attestations — accessed 2026-12-08.
- GitHub Docs, *Using artifact attestations to establish provenance for builds*. https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations — accessed 2026-12-08.
- GitHub Docs, *Immutable releases*. https://docs.github.com/en/code-security/supply-chain-security/understanding-your-software-supply-chain/immutable-releases — accessed 2026-12-08.
- GitHub Docs, *Managing releases in a repository*. https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository — accessed 2026-12-08.
- GitHub Docs, *Verifying the integrity of a release*. https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/verify-release-integrity — accessed 2026-12-08.
- `actions/attest` v4.2.2. https://github.com/actions/attest/releases/tag/v4.2.2 — accessed 2026-12-08.
- `actions/checkout` v7.0.1. https://github.com/actions/checkout/releases/tag/v7.0.1 — accessed 2026-12-08.
- `actions/setup-node` v7.2.0. https://github.com/actions/setup-node/releases/tag/v7.2.0 — accessed 2026-12-08.
- npm Docs, *Trusted publishing with OIDC*. https://docs.npmjs.com/trusted-publishers — accessed 2026-12-08.
- SLSA, *Build track basics v1.2*. https://slsa.dev/spec/v1.2/build-track-basics — accessed 2026-12-08.
- NIST SP 800-218, *SSDF 1.1*. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
