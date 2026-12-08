# Environment source register

## When to load this reference

Load when you need to support a claim about configuration precedence, secret injection, environment protection or parity, record review evidence, or decide whether a statement is documented, observed or assumed. Prefer the detected platform version and the project's effective configuration over any register entry.

## Source register

| Source | Supports | Edition or date | Checked |
|---|---|---|---|
| [Twelve-Factor App: Config](https://12factor.net/config) | Config separated from code; per-deploy configuration | 2017 revision | 2026-12-08 |
| [Twelve-Factor App: Build, release, run](https://12factor.net/build-release-run) | Build once, combine with config per deploy | 2017 revision | 2026-12-08 |
| [Kubernetes: ConfigMaps](https://kubernetes.io/docs/concepts/configuration/configmap/) | Configuration objects and update behavior | Living docs, current release line | 2026-12-08 |
| [Kubernetes: Secrets](https://kubernetes.io/docs/concepts/configuration/secret/) | Secret objects, encoding and consumption | Living docs, current release line | 2026-12-08 |
| [Kubernetes: Secrets good practices](https://kubernetes.io/docs/concepts/security/secrets-good-practices/) | Encryption at rest, least privilege, access and handling | Living docs | 2026-12-08 |
| [Docker Compose: variable interpolation](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/) | Interpolation syntax and precedence | Living docs | 2026-12-08 |
| [Docker Compose: secrets](https://docs.docker.com/compose/how-tos/use-secrets/) | Per-service secret mounts and build secrets | Living docs | 2026-12-08 |
| [GitHub: deployment environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) | Protection rules, environment secrets and variables | Living docs | 2026-12-08 |
| [GitLab: environments](https://docs.gitlab.com/ci/environments/) | Static and dynamic environments, scoped variables, stop behavior | Living docs | 2026-12-08 |
| [NIST SP 800-218 SSDF](https://csrc.nist.gov/pubs/sp/800/218/final) | Secure configuration and environment practices | Version 1.1, 2022-02-03 | 2026-12-08 |

## Version and edition notes

- **Kubernetes behavior follows the cluster version.** ConfigMap and Secret update propagation, immutable objects, encryption-at-rest configuration and admission controls differ by release and distribution. Check the server version, not the latest documentation alone.
- **Kubernetes Secrets are not encrypted by default at the API level.** Base64 encoding is not encryption. Encryption at rest depends on cluster configuration; confirm it rather than assuming it.
- **Docker Compose precedence is documented per source.** The current docs place the shell environment above `--env-file`, which is above the project `.env` file. Older clients and the Compose specification may differ; check the installed client. Secrets in Compose are documented for Linux containers.
- **GitHub environment features depend on plan and repository visibility.** Required reviewers, wait timers, environment secrets and deployment branch rules are not uniformly available. A workflow can create an environment by referencing it, but only an administrator can configure protection.
- **GitLab environment features depend on tier.** Protected environments, review apps, auto-stop and related controls vary across Free, Premium and Ultimate. Verify the detected tier.
- **Twelve-Factor is a 2017 design model.** The config and build/release/run separation remains sound; specific tool examples are dated.
- **NIST SP 800-218 is a framework, not a certification.** It describes practices; it does not certify an environment.

## How to use sources

1. **Read the effective system.** Inspect the rendered configuration, runtime identity and secret references before citing documentation.
2. **Name the platform and version.** "Kubernetes 1.x" and "Docker Compose vX" are different claims from "the docs say".
3. **Separate documented, observed and assumed.** Label an assumption; do not present a render as an applied environment.
4. **Cite the mechanism, not a brand.** "Use a scoped runtime identity and a reference" is portable; a copied provider command is not.
5. **Check tier and region.** A feature described in documentation may be unavailable in the project's plan.
6. **Do not cite a page you did not open.** If a source is unreachable, leave the claim unverified.
7. **Record the access date.** Living documentation changes without notice.

## What this skill does not source

- Pipeline stages, artifact promotion and approval: `devops-ci-cd`.
- Rollout strategy, canary and post-deploy verification: `devops-deployment`.
- Provisioning, state and infrastructure drift: `devops-infrastructure`.
- Secret storage, generation, rotation mechanics and leak response: `security-secrets`.
- Cost and capacity: `devops-cost`.
- Data classification and audit method: `security` and `security-auditing`.
- Application config loader behavior: `backend-configuration` or the owning framework skill.
- Schema migration design: `database-migrations`.

## Sources

- The Twelve-Factor App, *Config*, 2017. https://12factor.net/config — accessed 2026-12-08.
- The Twelve-Factor App, *Build, release, run*, 2017. https://12factor.net/build-release-run — accessed 2026-12-08.
- Kubernetes, *ConfigMaps*, living. https://kubernetes.io/docs/concepts/configuration/configmap/ — accessed 2026-12-08.
- Kubernetes, *Secrets*, living. https://kubernetes.io/docs/concepts/configuration/secret/ — accessed 2026-12-08.
- Kubernetes, *Good practices for Kubernetes Secrets*, living. https://kubernetes.io/docs/concepts/security/secrets-good-practices/ — accessed 2026-12-08.
- Docker, *Set, use, and manage variables in a Compose file with interpolation*, living. https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/ — accessed 2026-12-08.
- Docker, *Manage secrets securely in Docker Compose*, living. https://docs.docker.com/compose/how-tos/use-secrets/ — accessed 2026-12-08.
- GitHub, *Managing environments for deployment*, living. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitLab, *Environments*, living. https://docs.gitlab.com/ci/environments/ — accessed 2026-12-08.
- NIST, *SP 800-218, SSDF Version 1.1*, 2022-02-03. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
