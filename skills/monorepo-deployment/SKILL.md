---
name: monorepo-deployment
description: "Plan and review monorepo deployment boundaries: one immutable artifact per deployable, environment isolation, affected deployment selection, integration and contract tests across packages, shared-type compatibility, migration sequencing, rollout order, rollback and partial-failure handling. Use when a shared package ships to several apps, versions drift between services, or a deploy leaves mixed old and new code. Does not own provisioning, environment inventory or post-deploy verification."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: monorepo
  category: developer-tooling
  kind: capability
---

# Monorepo deployment

## Purpose and activation

Outcome: every deployable has one identifiable artifact, each environment receives only the deployables that changed, cross-package contracts are tested against the versions that will coexist, schema changes are sequenced so old and new code can run, and a partial failure has a defined stop, resume or rollback path.

Activate this skill when:

- A shared library change must reach several apps or services, and it is unclear which deployables to release.
- One deployable ships independently while its consumers still run an older contract.
- Staging and production receive different builds of the same commit, or an artifact cannot be identified after deploy.
- You must choose deploy order across services that share types, events or a database.
- A migration must ship with code, and rollback would restore code against a changed schema.
- A deployment partially succeeded: some services are new, others old, and the system is in a mixed state.
- You must define integration or contract tests that cross package boundaries before promotion.

The deliverable is a deployment plan and evidence checklist. The user builds, promotes, deploys, migrates and rolls back after review.

## When not to use

- **Provisioning, infrastructure plan/apply, networking, DNS, TLS or cloud resources.** Use `devops-infrastructure`.
- **Environment inventory, parity, configuration precedence or secret separation.** Use `devops-environments`.
- **Post-deploy health checks, smoke tests, canary analysis or verification of a running release.** Use `devops-deployment`. This skill prepares the release and the check list; it does not probe production.
- **Executing a rollback during an incident.** Use `reliability-rollback`; `reliability-incident-response` owns the incident.
- **Schema design, migration authoring or query behavior.** Use `database` and `database-migrations`; this skill owns sequencing across deployables.
- **Version numbers, changelogs, tags and release records.** Use `devops-release`; workspace version mechanics belong to `monorepo-workspaces`.
- **Task graph, cache keys or affected builds.** Use `monorepo-builds`; this skill consumes its outputs.
- **Package boundaries, public entry points or dependency direction.** Use `monorepo-structure`.
- **Running a build, promotion, migration, deploy or rollback.** The user performs those actions.

## Project discovery

Map deployables before proposing an order.

| Area | What to find |
|---|---|
| Deployables | Apps, services, jobs, static sites and scheduled workers; which are independently released and which are bundled into one runtime. |
| Artifacts | Image, bundle, package, function archive or binary; build command, output path, digest or content hash and registry or store. |
| Internal graph | Which packages are compiled or bundled into each deployable; which services call each other; shared types, schemas, events and database objects. |
| Environments | Names and order, account or cluster per environment, deploy mechanism, approval rules and who may promote. |
| Configuration | What is injected at deploy time, what is baked into the artifact, and where secrets and environment-specific values come from. |
| Change selection | How the build tool reports changed packages and deployables; whether a shared-package change maps to every consumer. |
| Tests | Integration, contract and end-to-end suites; which versions they exercise; whether they run against a deployed environment or an isolated one. |
| Compatibility | Shared type and wire-format versioning, additive versus breaking changes, consumer rollout lag and deprecation windows. |
| Data | Migration tool and revision, expand/contract capability, backfill jobs, and whether the previous application version can run against the new schema. |
| Rollback | Previous artifact per deployable, retention, schema compatibility, feature flags and the decision owner. |
| Acceptance | The version matrix, test evidence and stop conditions a reviewer accepts, and who may authorize production. |

## Workflow

1. **Inventory deployables and artifacts.** Name each independently released unit and the artifact it produces. A package that is only compiled into an app is not a deployable; a service, worker or static site is. Record the artifact identity the registry or platform exposes.
2. **Draw the artifact boundary.** Decide what is bundled into each deployable and what is deployed separately. A shared library normally ships inside every consumer; a shared service has its own artifact and contract. Do not deploy an internal library as a standalone service merely because it has a version.
3. **Build once per deployable.** Produce one artifact per deployable from one commit, identify it by digest or content hash, and promote that identity. Do not rebuild per environment; a rebuild makes staging evidence irrelevant to production.
4. **Define the environment matrix.** For each environment record which deployables exist, which version is expected, and which configuration differs. Environment isolation means separate identities, data stores, credentials and failure domains, not only a different URL.
5. **Select affected deployables.** Walk from changed packages through reverse dependencies to deployables. A shared package change selects every deployable that bundles it. A change to a service boundary selects the provider and the consumers that must tolerate the new contract. When selection is uncertain, deploy conservatively and record why.
6. **Test across the boundary.** Run integration tests for provider and consumer together, and contract tests for the versions that will coexist during rollout. Compile shared types against both old and new consumers. A type that compiles is not proof that the runtime payload is compatible; validate the wire shape where the risk exists.
7. **Classify compatibility.** Additive fields, optional capabilities and tolerant readers are usually safe. Renames, removals, type narrowing, required fields and semantic changes are breaking. For each breaking change, choose lockstep deployment, a versioned endpoint or an expand/contract transition.
8. **Sequence migrations.** Expand the schema first, deploy code that writes both shapes or tolerates both, backfill, switch reads, then contract in a later release. Never combine a destructive migration with the first deploy of dependent code. State which application versions can run at each step.
9. **Order the rollout.** Deploy providers before consumers for additive changes; deploy consumers before removal for deprecations; deploy the schema expansion before either. For lockstep changes, define a maintenance window or a compatible intermediate version. Keep one production change in flight unless the platform supports safe concurrency.
10. **Plan partial failure.** Define what happens when deployable two of four fails: stop, keep the successful versions, verify the mixed matrix, and either complete forward or roll back the failed unit and its dependents. Do not retry blindly or redeploy everything to make the dashboard green.
11. **Plan rollback.** Record the previous artifact for each deployable, the schema state it expects, and whether rollback is independent or coordinated. A rollback that restores old code against a contracted schema is not a rollback.
12. **Report.** State the artifact map, environment matrix, selected deployables, compatibility decisions, migration order, rollout order, partial-failure rule, rollback target and every command left to the user. Never claim a build, migration or deploy ran.

### Artifact and environment decisions

| Decision | Default | Trade-off |
|---|---|---|
| One artifact per deployable | Yes | More artifacts to track, but independent rollback and blast radius |
| Bundle shared library into each consumer | Yes for libraries | Consumer releases carry the change; no separate library runtime |
| Deploy shared service separately | When it has its own runtime and contract | Requires versioned contract and consumer compatibility |
| Build once, promote by digest | Yes | Needs a registry or artifact store with retention |
| Rebuild in each environment | Only with a documented reason | Different bytes make staging evidence weak |
| Lockstep release of several deployables | Only for a genuinely atomic contract | Larger blast radius and a harder partial failure |
| Independent release with tolerant readers | Preferred for most changes | Requires additive design and a deprecation window |

### Compatibility and migration sequence

| Change | Safe first step | Then | Rollback implication |
|---|---|---|---|
| Add optional field or endpoint | Deploy provider | Deploy consumers when ready | Old consumers ignore it; easy |
| Add required field | Provider writes both, consumers tolerate absence | Make required after all consumers update | Old consumers may break if required too early |
| Rename field or endpoint | Write old and new, read both | Migrate consumers, then remove old | Keep the old path until the window closes |
| Remove field or endpoint | Stop writing after consumers stop reading | Remove in a later release | Removal is not reversible without restoring the old contract |
| Narrow a type or enum | Accept both values | Reject old value after the window | Old producers may fail at runtime |
| Destructive schema change | Expand and backfill | Switch reads, then contract later | Old code may not run against the new schema |
| Change event payload | Publish both versions or a compatible superset | Migrate consumers, then retire | Consumers on the old shape need the old event retained |

## Correctness, security, performance and operations

**Correctness**

- The artifact deployed must equal the artifact tested and promoted. Read the identity back from the environment; a version label can be reused.
- Affected selection must include every deployable that bundles a changed package. Test with a shared-package change, not only a leaf change.
- A contract test must exercise the versions that coexist during rollout, not only the final pair.
- Shared types describe the compile-time shape. Runtime compatibility also depends on serialization, defaults, nullability and unknown-field handling.
- A migration is part of the release, not a side task. State the schema revision each application version expects.

**Security**

- Promote artifacts from a trusted store by digest. Do not deploy from a mutable tag, a developer workspace or a branch head that can move.
- Keep environment credentials scoped to that environment. A staging identity must not be able to deploy to production or read production secrets.
- Do not bake secrets into artifacts, build arguments, image layers or static bundles. Inject references at deploy time through the environment's secret mechanism.
- Treat deploy scripts, migration jobs and rollback scripts as privileged code. They need review, least privilege and an audit trail.
- Do not disable authorization, TLS verification or a security check to make a mixed-version rollout pass.

**Performance**

- Deploy only affected deployables. Releasing everything increases rollout time and the surface for partial failure.
- Keep artifact size and startup time within the environment's budget; a larger bundle slows every promotion and cold start.
- Run contract and integration tests in parallel where they are independent, but keep one required aggregate result.
- Do not trade a compatibility check for a faster rollout. Record the check that remained.

**Operations**

- Name the environment in every promotion, migration and deploy record. Staging success is not a production guarantee.
- Serialize production changes unless the platform supports independent, reversible units. A cancelled run must not leave a half-applied migration.
- Keep the current and previous known-good artifact for every deployable, plus the migration revision needed to run them.
- Define who may approve a breaking contract, a destructive migration or a rollback that crosses deployables.
- Emit a deploy marker with artifact identity, environment, actor and timestamp so logs and dashboards can be read against the change.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Rebuild per environment | Staging and production bytes differ for one commit | Stop promotion, identify the tested artifact, promote that identity, remove the rebuild step. |
| Shared package not deployed | A consumer still runs an old copy of a changed library | Fix affected mapping, redeploy every consumer, and add a shared-change selection test. |
| Mixed contract failure | Provider is new, consumer is old and requests fail | Stop the rollout, verify the compatible window, deploy the missing side or restore the provider. |
| Type-compatible, runtime-incompatible | Code compiles but payload validation or deserialization fails | Add runtime contract tests, make the change additive, or version the payload. |
| Migration before code | New schema is live but old code cannot write or read | Roll forward with a compatible code version or restore the schema from the documented plan; never assume code rollback is enough. |
| Code before migration | New code expects a column or table that does not exist | Apply the expand step, verify, then resume; do not repeatedly restart the deploy. |
| Partial deployment | Some deployables new, others old, system degraded | Freeze further changes, record the version matrix, and complete forward or roll back the failed unit and dependents. |
| Rollback target missing | Previous artifact expired or schema no longer compatible | Stop, restore from the artifact store or rebuild from the recorded commit, and define a forward fix. |
| Environment bleed | Staging deploy touches production data or credentials | Stop, revoke the credential, assess the write scope, and separate identities and stores before retrying. |
| Unverified claim | "Deployed and compatible" without a version matrix or test | Mark unverified and name the check and owner that must close it. |

Diagnose in order: artifact identity, environment, deployable version matrix, contract compatibility, migration revision, then rollback availability. Do not start by redeploying everything.

## Verification and completion criteria

Verification here is planning and evidence review. Post-deploy probes belong to `devops-deployment`.

- Artifact map: every deployable has a build command, output, identity and retention location.
- Promotion record: the identity tested in staging equals the identity intended for production.
- Selection evidence: a synthetic shared-package change selects every consumer; a leaf change selects only its deployable.
- Contract evidence: integration and contract tests list the provider and consumer versions exercised.
- Migration evidence: the expand, backfill, switch and contract steps are ordered, with the application versions supported at each step.
- Rollback evidence: previous artifact, schema compatibility and decision owner are recorded per deployable.

Complete when:

1. Every deployable and its artifact boundary are named.
2. Each environment is identified with its own artifact versions, configuration source and credentials.
3. Affected deployment selection is derived from the package graph and reverse dependencies, with a conservative fallback.
4. Cross-package contracts are tested for the versions that coexist during rollout, including runtime shape where the risk exists.
5. Migration steps are sequenced with the code versions they support, and a destructive step is separated from the first dependent deploy.
6. Rollout order, concurrency, partial-failure handling and rollback targets are documented.
7. Every build, migration, promotion, deploy and rollback remains explicitly unexecuted.

## Related first-party skills

Load only what the task needs. The monorepo capabilities are independently selectable.

- `monorepo` — family entry point for repository shape, graph and release coordination.
- `monorepo-workspaces` — versions, protocols and publish order for packages that ship independently.
- `monorepo-builds` — task graph, artifact production and affected build selection this plan consumes.
- `monorepo-structure` — package boundaries, shared types and dependency direction.
- `devops-deployment` — post-deploy verification, smoke tests and canary analysis.
- `devops-environments` — environment inventory, parity and configuration layering.
- `devops-infrastructure` — provisioning, networking and platform resources.
- `devops-ci-cd` — stage design, artifact promotion and approval gates.
- `devops-release` — version records, changelogs and release approval.
- `reliability-rollback` and `reliability-incident-response` — rollback execution and incident command.
- `database-migrations` — schema change mechanics, expand/contract and backfill.
- `testing-integration`, `testing-contract` and `testing-end-to-end` — the suites that prove cross-package behavior.
- `security-secrets` — secret injection, rotation and leak response.
- `docker-images` and `docker-operations` — image identity, promotion and runtime concerns when containers are the artifact.
- `github-actions-releases` — environments, OIDC and immutable release mechanics when GitHub is the platform.

If a named skill is unavailable, apply this skill's method and record the gap; do not invent its procedure.

## External recommendations

None. No external skill, deployment pipeline, migration script, environment template or rollout tool is recommended or bundled. Deployable topology, environment models and platform behavior vary too much for a generic external artifact to be authoritative, and a copied pipeline would carry unpinned trust and license terms. The first-party fallback is this skill, its references and the official documentation for the detected platform, database and build tool.

## Sources

- The Twelve-Factor App, *Build, release, run* — strict separation of build, release and run, and immutable release identity; accessed 2026-12-08: https://12factor.net/build-release-run.
- The Twelve-Factor App, *Config* — configuration in the environment, not baked into the artifact; accessed 2026-12-08: https://12factor.net/config.
- The Twelve-Factor App, *Dev/prod parity* — keeping environments comparable while isolating them; accessed 2026-12-08: https://12factor.net/dev-prod-parity.
- SLSA, *Specification v1.2* — provenance and artifact integrity for promoted artifacts; accessed 2026-12-08: https://slsa.dev/spec/v1.2/.
- Google SRE Workbook, *Canarying Releases* — canary population, baseline and abort criteria; accessed 2026-12-08: https://sre.google/workbook/canarying-releases/.
- Kubernetes, *Deployments* and *Rolling back a Deployment* — revision identity and rollout behavior; accessed 2026-12-08: https://kubernetes.io/docs/concepts/workloads/controllers/deployment/. Confirm the cluster version.
- Martin Fowler, *ParallelChange* (expand/contract) — additive schema and interface transitions; accessed 2026-12-08: https://martinfowler.com/bliki/ParallelChange.html.
- pnpm, *Workspaces* and *Catalogs* — internal package relationships and publish conversion that determine what is bundled versus independently released; accessed 2026-12-08: https://pnpm.io/workspaces, https://pnpm.io/catalogs.
- Turborepo, *Caching* and *Configuring turbo.json* — artifact outputs and task boundaries that feed deployable artifacts; accessed 2026-12-08: https://turborepo.com/docs/crafting-your-repository/caching, https://turborepo.com/docs/reference/configuration.
- Nx, *Run Only Tasks Affected by a PR* — change selection and output dependencies that inform affected deployment; accessed 2026-12-08: https://nx.dev/ci/features/affected.
- Changesets v3.1.0, *Versioning and Publishing* — independent package versions and tags for deployables published as packages; accessed 2026-12-08: https://changesets.dev/guide/versioning-and-publishing.

Platform rollout semantics, migration capabilities and artifact retention differ by provider and version. Confirm the deployed platform and database before making a version-specific claim.

## Reference map

| File | Load when |
|---|---|
| [Artifact boundaries](references/artifact-boundaries.md) | You are deciding what is a deployable, what is bundled, how to identify an artifact or how to keep independent release and rollback. |
| [Environment isolation](references/environment-isolation.md) | You are mapping environments, configuration, credentials, promotion or data isolation. |
| [Failure modes](references/failure-modes.md) | A partial deploy, contract break, migration ordering error or missing rollback target needs diagnosis. |
| [Sources](references/sources.md) | You need the dated register, platform-version gates or citation rules. |
