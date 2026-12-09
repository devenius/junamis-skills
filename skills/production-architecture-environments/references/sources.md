# Environment and delivery source register

## When to load this reference

Load when you need to support a claim about environment isolation, artifact provenance, protected environments, CI identity or affected builds, or when recording review evidence. Prefer the detected platform version and the project's effective configuration over any register entry.

## Source register

| Source | Supports | Edition or date | Checked |
|---|---|---|---|
| [Twelve-Factor App: Config](https://12factor.net/config) | Configuration separated from code; per-deploy configuration | 2017 revision | 2026-12-09 |
| [Twelve-Factor App: Build, release, run](https://12factor.net/build-release-run) | Build once, combine with configuration for each release | 2017 revision | 2026-12-09 |
| [Twelve-Factor App: Dev/prod parity](https://12factor.net/dev-prod-parity) | Keeping environments similar enough that evidence transfers | 2017 revision | 2026-12-09 |
| [SLSA specification v1.2](https://slsa.dev/spec/v1.2/) | Artifact provenance, build integrity and verification | Version 1.2, approved 2025-11-12; current at check | 2026-12-09 |
| [GitHub: OpenID Connect](https://docs.github.com/en/actions/concepts/security/openid-connect) | Short-lived workflow identity, claims and trust scoping | Living docs | 2026-12-09 |
| [GitHub: Managing environments for deployment](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) | Protected environments, reviewers, branch rules, environment secrets | Living docs | 2026-12-09 |
| [GitLab: Protected environments](https://docs.gitlab.com/ci/environments/protected_environments/) | Deploy access, approvers, group protection and tiers | Living docs | 2026-12-09 |
| [Nx: Run Only Tasks Affected by a PR](https://nx.dev/ci/features/affected) | Affected selection from changed files and declared inputs | Living docs | 2026-12-09 |
| [pnpm: Workspace](https://pnpm.io/workspaces) | Workspace graph, `workspace:` protocol and shared lockfile | Living docs | 2026-12-09 |
| [NIST SP 800-218, SSDF v1.1](https://csrc.nist.gov/pubs/sp/800/218/final) | Secure build, environment and supply-chain practices | Version 1.1, published 2022-02 | 2026-12-09 |

## Version and edition notes

- **SLSA follows the specification release.** v1.2 is the approved version at check time; it added a Source Track alongside the Build Track. Attestation formats and level requirements can change between versions, so cite the version you actually verified.
- **Nx affected semantics depend on the version.** Current documentation describes task-based selection driven by declared inputs and outputs. Nx 23 and earlier used project-based selection; workspaces can keep the legacy behavior with `affected.legacy`. Confirm the workspace version and configuration.
- **pnpm workspace behavior follows the installed version.** `pnpm-workspace.yaml`, the `workspace:` protocol and lockfile handling have changed across major versions. Check the project's `packageManager` field.
- **GitHub environment features depend on plan and repository visibility.** Users on Free plans can only configure environments for public repositories; protection rules, environment secrets and deployment branch policies vary. A workflow can create an environment by referencing it, but only an administrator can configure protection.
- **GitHub OIDC subject claims have changed.** Newer repositories use an immutable default subject format that includes owner and repository IDs. Verify the claim format against the detected repository and platform.
- **GitLab protected environment features depend on tier.** Protected environments and group-level protection are Premium and Ultimate features; deployment approvals and related controls also vary. Verify the detected tier.
- **Twelve-Factor is a 2017 design model.** Its config and build/release/run separation remains sound; its tool examples are dated.
- **NIST SSDF is a framework, not a certification.** It describes practices and does not certify an environment or supply chain.

## How to use sources

1. Read the effective system before citing documentation: rendered configuration, runtime identity, secret references and artifact digest.
2. Name the platform and version. "Nx affected on this workspace version" is a different claim from "the docs say".
3. Separate documented, observed and assumed. Label assumptions and never present a render as an applied environment.
4. Cite the mechanism, not a brand. "Promote by digest with verified provenance" is portable; a copied vendor command is not.
5. Check tier, plan and region. A feature in documentation may be unavailable in the project.
6. Do not cite a page you did not open. Leave the claim unverified if a source is unreachable.
7. Record the access date; living documentation changes without notice.

## What this skill does not source

- Configuration precedence, parity matrix and drift detail: `devops-environments`.
- Pipeline stages, promotion gates and approval implementation: `devops-ci-cd`.
- Rollout strategy, canary and post-deploy verification: `devops-deployment`.
- Workspace task graph, caching and affected-build mechanics: `monorepo-builds`.
- Compatibility, migration sequencing and rollout order: `monorepo-deployment`.
- Provisioning accounts, clusters and networks: `devops-infrastructure`.
- Secret storage, rotation and leak response: `security-secrets`.
- Schema migration design: `database-migrations`.
- Rollback execution during an incident: `reliability-rollback`.

## Sources

- The Twelve-Factor App, *Config*, *Build, release, run*, *Dev/prod parity*, 2017. https://12factor.net/config, https://12factor.net/build-release-run, https://12factor.net/dev-prod-parity — accessed 2026-12-09.
- SLSA, *Specification v1.2*, approved 2025-11-12. https://slsa.dev/spec/v1.2/ — accessed 2026-12-09.
- GitHub, *OpenID Connect*, living. https://docs.github.com/en/actions/concepts/security/openid-connect — accessed 2026-12-09.
- GitHub, *Managing environments for deployment*, living. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-09.
- GitLab, *Protected environments*, living. https://docs.gitlab.com/ci/environments/protected_environments/ — accessed 2026-12-09.
- Nx, *Run Only Tasks Affected by a PR*, living. https://nx.dev/ci/features/affected — accessed 2026-12-09.
- pnpm, *Workspace*, living. https://pnpm.io/workspaces — accessed 2026-12-09.
- NIST, *SP 800-218, Secure Software Development Framework (SSDF) Version 1.1*, 2022-02. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-09.
