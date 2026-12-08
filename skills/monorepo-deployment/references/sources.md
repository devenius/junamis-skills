# Deployment sources and version gates

## When to load this reference

Load this when a deployment claim depends on a platform, database or artifact-retention version, when the release record needs a dated source, or when you must separate documented platform behavior from a pattern observed once.

## Version anchors used at authoring

Checked 2026-12-08. These are orientation, not installed facts.

| Tool or platform | Anchor | Note |
|---|---|---|
| pnpm | 12.28.0 (2026-12-07) | Workspace and publish behavior behind package-based deployables |
| Turborepo | 2.11.14 (2026-12-06) | Task outputs that feed deployable artifacts |
| Nx | 24.1.1 (2026-12-03) | Affected selection used for deployment mapping |
| Changesets | CLI 3.1.0 | Version and tag behavior for published packages |
| Kubernetes | No version asserted | Deployment revision and rollback semantics are version-specific |
| PostgreSQL | No version asserted | Migration and rollback capabilities depend on engine and tool |

The authoring environment had no deployment platform, Kubernetes cluster, database or task-runner binary available. Every operational claim must be re-established from the project under review.

## What each source supports

| Claim area | Primary source | Confidence |
|---|---|---|
| Build/release/run separation and immutable release | Twelve-Factor App | Stable principle |
| Configuration outside the artifact | Twelve-Factor App | Stable principle |
| Environment parity and drift | Twelve-Factor App | Stable principle |
| Artifact provenance and integrity | SLSA v1.2 | Specification |
| Canary population and abort criteria | Google SRE Workbook | Practice guidance, not a platform contract |
| Rollout and revision rollback | Kubernetes documentation | Version-specific |
| Expand/contract migration sequencing | Martin Fowler, *ParallelChange* | Pattern, not a tool contract |
| Environment-scoped secrets and approvals | GitHub environment docs | Plan- and edition-dependent |
| Package version and tag behavior | Changesets docs | CLI-version-dependent |

## Version gates to confirm before advising

1. **Deployable inventory.** Which units have their own runtime, and which are bundled?
2. **Artifact store.** Does it support immutable digests, retention and previous-version lookup?
3. **Platform rollout.** Rolling, blue/green, canary, recreate or serverless versioning? What does rollback actually do?
4. **Environment model.** Accounts, projects, clusters, namespaces, reviewers and secret scopes.
5. **Configuration source.** Which values are injected, which are baked, and how missing values fail.
6. **Database and migration tool.** Transactional DDL, lock behavior, backfill support and down-migration capability.
7. **Contract mechanism.** Schema registry, versioned API, feature flags or tolerant readers.
8. **Observability.** Which labels separate environments and deployables, and which signals drive a stop.
9. **Retention.** How many previous artifacts and how much evidence remain available.

If a gate cannot be answered from the repository, mark the advice conditional and name the command or document that would answer it.

## Citation rules

- Cite the page and retrieval date. Do not cite a version you did not confirm.
- Distinguish a platform guarantee from a team convention. The second needs an owner.
- Do not invent flags, environment variables, rollout strategies or retention limits.
- Do not quote availability numbers, rollback time or blast-radius percentages without a measured source.
- Mark preview, beta and plan-gated behavior explicitly.
- When a page covers several providers, state which one the advice applies to.

## Sources

- The Twelve-Factor App, *Build, release, run* — accessed 2026-12-08: https://12factor.net/build-release-run
- The Twelve-Factor App, *Config* — accessed 2026-12-08: https://12factor.net/config
- The Twelve-Factor App, *Dev/prod parity* — accessed 2026-12-08: https://12factor.net/dev-prod-parity
- SLSA, *Specification v1.2* — accessed 2026-12-08: https://slsa.dev/spec/v1.2/
- Google SRE Workbook, *Canarying Releases* — accessed 2026-12-08: https://sre.google/workbook/canarying-releases/
- Kubernetes, *Deployments* — accessed 2026-12-08: https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
- Kubernetes, *Rolling back a Deployment* — accessed 2026-12-08: https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#rolling-back-a-deployment
- Martin Fowler, *ParallelChange* — accessed 2026-12-08: https://martinfowler.com/bliki/ParallelChange.html
- GitHub, *Managing environments for deployment* — accessed 2026-12-08: https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments
- GitHub, *OpenID Connect* — accessed 2026-12-08: https://docs.github.com/en/actions/concepts/security/openid-connect
- pnpm, *Workspaces* — accessed 2026-12-08: https://pnpm.io/workspaces
- Turborepo, *Caching* — accessed 2026-12-08: https://turborepo.com/docs/crafting-your-repository/caching
- Nx, *Run Only Tasks Affected by a PR* — accessed 2026-12-08: https://nx.dev/ci/features/affected
- Changesets, *Versioning and Publishing* — accessed 2026-12-08: https://changesets.dev/guide/versioning-and-publishing
- NIST, *SP 800-218, SSDF 1.1* — accessed 2026-12-08: https://csrc.nist.gov/pubs/sp/800/218/final

Platform and database behavior changes by version and plan. Record the access date and re-check before making a compliance or rollback guarantee.
