# CI/CD source register

## When to load this reference

Load when you need to support a pipeline claim, record review evidence, check which edition or version a statement applies to, or decide whether a behavior is documented, observed or assumed. Prefer the detected platform's current documentation and the repository's actual configuration over any register entry.

## Source register

| Source | Supports | Edition or date | Checked |
|---|---|---|---|
| [GitHub Actions workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) | Triggers, filters, jobs, steps, permissions, matrices, artifacts | Living docs | 2026-12-08 |
| [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use) | Least privilege, secret masking, injection, untrusted checkout, pinning, runners | Living docs | 2026-12-08 |
| [GitHub Actions OIDC](https://docs.github.com/en/actions/concepts/security/openid-connect) | Short-lived cloud credentials and token claims | Living docs | 2026-12-08 |
| [GitHub deployment environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) | Required reviewers, wait timer, branch rules, environment secrets | Living docs | 2026-12-08 |
| [GitLab CI environments](https://docs.gitlab.com/ci/environments/) | Static and dynamic environments, scoped variables, stop actions | Living docs | 2026-12-08 |
| [SLSA specification v1.2](https://slsa.dev/spec/v1.2/) | Supply-chain levels, provenance and build integrity | Approved, v1.2 | 2026-12-08 |
| [SLSA build track basics](https://slsa.dev/spec/v1.2/build-track-basics) | Build L0–L3 definitions | Approved, v1.2 | 2026-12-08 |
| [NIST SP 800-218 SSDF](https://csrc.nist.gov/pubs/sp/800/218/final) | Secure build and release practices | Version 1.1, 2022-02-03 | 2026-12-08 |
| [Twelve-Factor App: build, release, run](https://12factor.net/build-release-run) | Separation of build, release and run; immutable release | 2017 revision | 2026-12-08 |
| [OpenSSF Scorecard checks](https://github.com/ossf/scorecard/blob/main/docs/checks.md) | Dangerous-Workflow, Token-Permissions, Pinned-Dependencies | Living docs | 2026-12-08 |

## Version and edition notes

- **GitHub.com and GitHub Enterprise Server are not identical.** Workflow syntax, available events, environment protection rules, OIDC claims, attestation support and runner images can differ by edition and version. Confirm the detected server version.
- **GitHub plan and repository visibility change environment behavior.** Environment protection rules and environment secrets are limited on some plans and for private repositories. Do not assume a feature because the documentation describes it.
- **The GitHub OIDC default subject format changed.** Repositories created after 2026-07-15 use an immutable default subject including owner and repository IDs; older repositories may use the previous format. Trust policies must match the actual claim.
- **GitLab feature tiers differ.** Protected environments, review apps, auto-stop and deployment features vary by Free, Premium and Ultimate. Verify the detected tier.
- **SLSA v1.2 is current and approved; v1.1 is retired.** The levels and tracks changed across versions. Say which revision a level claim refers to.
- **NIST SP 800-218 is a framework, not a compliance certificate.** Applying its practices supports a claim; it does not by itself establish compliance.
- **Twelve-Factor is a design model from 2017.** Its build/release/run separation remains useful; specific tooling advice in it is dated.
- **Scorecard rule sets change.** A check name or scoring tier may differ from the version in use.

## How to use sources

1. **Read the system first.** Inspect the repository, workflow files, runner configuration and environment settings before citing a platform page.
2. **State the platform and version.** "GitHub Actions on github.com" is a different claim from "GitHub Enterprise Server 3.x".
3. **Separate documented, observed and assumed.** Label an assumption and do not present it as tested behavior.
4. **Cite the mechanism, not a copied snippet.** A portable rule such as "pin to a full commit SHA" beats vendor-specific YAML pasted without context.
5. **Do not cite a page you did not open.** If a source is unreachable, leave the claim unverified.
6. **Record the access date.** Living documentation changes without a version announcement.
7. **Prefer primary sources.** Platform documentation for behavior, SLSA and NIST for supply-chain requirements, the project for what is actually configured.

## What this skill does not source

- Post-deploy health, smoke and canary method: `devops-deployment`.
- Semantic versioning and changelog conventions: `devops-release`.
- Environment inventory and configuration precedence: `devops-environments`.
- Provisioning, plan review and infrastructure state: `devops-infrastructure`.
- Secret storage, rotation and leak response: `security-secrets`.
- Signing trust, SBOM policy and dependency risk: `security-supply-chain`.
- Application test design: `testing` and its children.
- Rollback execution and incident command: `reliability-rollback`, `reliability-incident-response`.

## Sources

- GitHub, *Workflow syntax for GitHub Actions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- GitHub, *Secure use reference*, living. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
- GitHub, *OpenID Connect*, living. https://docs.github.com/en/actions/concepts/security/openid-connect — accessed 2026-12-08.
- GitHub, *Managing environments for deployment*, living. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitLab, *Environments*, living. https://docs.gitlab.com/ci/environments/ — accessed 2026-12-08.
- SLSA, *Specification v1.2*, Approved. https://slsa.dev/spec/v1.2/ — accessed 2026-12-08.
- SLSA, *Build track basics*, v1.2. https://slsa.dev/spec/v1.2/build-track-basics — accessed 2026-12-08.
- NIST, *SP 800-218, SSDF Version 1.1*, 2022-02-03. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
- The Twelve-Factor App, *Build, release, run*, 2017. https://12factor.net/build-release-run — accessed 2026-12-08.
- OpenSSF, *Scorecard check documentation*, living. https://github.com/ossf/scorecard/blob/main/docs/checks.md — accessed 2026-12-08.
