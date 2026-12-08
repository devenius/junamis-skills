# Deployment failure modes and recovery

## When to load this reference

Load this when a monorepo release partially succeeds, services end up on incompatible versions, a migration blocks a rollback, a shared package change misses a consumer, or a deploy crosses an environment boundary.

## Diagnosis order

1. **Environment.** Which environment, account, cluster or project actually changed?
2. **Artifact identity.** Which digest or version is running for each deployable?
3. **Version matrix.** Which deployables are new, which are old, and which contracts do they speak?
4. **Migration revision.** What schema is live, and which application versions can run against it?
5. **Configuration.** Which key set or secret version did each deployable receive?
6. **Rollback target.** Is the previous artifact available and still schema-compatible?
7. **Blast radius.** Which users, regions, tenants or downstream services are affected?

Do not redeploy everything before recording the matrix. A second deploy destroys the evidence of the first failure.

## Partial deployment

A partial deployment is the normal failure mode of independent release.

| Situation | Immediate action | Then |
|---|---|---|
| Some deployables new, none failing | Freeze further changes and complete the matrix | Finish forward if contracts are compatible |
| Provider new, consumer old, additive change | Verify old consumer behavior | Deploy consumers on their own schedule |
| Provider new, consumer old, breaking change | Stop and restore the provider or deploy a compatible shim | Redesign as expand/contract |
| Consumer new, provider old, required field | Deploy provider first or make the consumer tolerant | Reorder the rollout |
| One deployable failed to start | Keep the previous version for that unit | Fix forward or roll back that unit |
| Failed unit is a dependency of live units | Treat the whole set as degraded | Roll back dependents or restore the dependency |

Record the version matrix before and after each action.

## Contract failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| 4xx or validation errors after provider deploy | Consumer sends a removed or narrowed field | Restore the provider or accept both shapes; deploy consumers before removal |
| Deserialization error in a worker | Event payload changed without a compatible window | Publish both versions or a superset; replay from a safe point if needed |
| Type-check passes, runtime fails | Compile-time type does not describe the wire format | Add runtime contract tests and tolerant parsing |
| One consumer breaks, others fine | That consumer had a stricter assumption | Fix the consumer or version the contract; do not assume the provider is universally correct |
| Silent data loss | New code drops unknown fields | Make the reader preserve unknown fields or version the payload |

A contract is not only a TypeScript type. It includes JSON shape, nullability, defaults, enum values, status codes, event ordering and idempotency.

## Migration ordering failures

| Symptom | Cause | Recovery |
|---|---|---|
| New code cannot find a column | Code deployed before the expand migration | Apply the expand step, verify, resume; do not loop restarts |
| Old code cannot write after migration | Contraction happened before old code drained | Restore compatibility, re-add the old column or path, delay contraction |
| Backfill competes with live traffic | Backfill ran without throttling or a separate window | Pause or throttle, verify progress, resume |
| Migration partially applied | Failure mid-script without a transaction | Inspect the schema, apply the idempotent remainder, record the revision |
| Rollback restores old code against new schema | Contraction was bundled with the first deploy | Roll forward with a compatible version; a code rollback alone is not a data rollback |
| Two deployables migrate the same object | No single migration owner | Stop both, assign ownership, reconcile the schema |

The safe sequence is expand, dual-write or tolerant read, backfill, switch reads, contract later. State which application versions are supported at each step.

## Artifact and promotion failures

| Symptom | Cause | Recovery |
|---|---|---|
| Running digest differs from the promoted digest | Rebuild, mutable tag or wrong environment | Stop, identify the running artifact, redeploy the promoted digest |
| Previous artifact expired | Retention too short | Restore from the artifact store or rebuild from the recorded commit; extend retention |
| Artifact contains a secret | Build argument, baked config or copied file | Revoke and rotate, remove the value, rebuild, and audit access |
| Promotion succeeded, deploy failed | Platform, permission or configuration issue | Fix the deploy path, not the artifact; retry the same digest |
| Two environments share a credential | Environment bleed | Revoke, separate identities, audit recent changes |

## Selection failures

| Symptom | Cause | Recovery |
|---|---|---|
| Shared package change reaches one app only | Selection stops at the changed package | Map reverse dependencies to all consumers; redeploy the missing apps |
| Unrelated apps redeploy on every change | Selection is too broad or root tooling changed | Narrow the mapping only if the tooling change is proven irrelevant |
| A service consuming a shared contract is skipped | Contract dependency is not in the package graph | Add an explicit edge or a deployment-level dependency |
| New deployable never selected | Not registered in the mapping | Add it and test a synthetic change |

## Rollback failures

| Situation | Action |
|---|---|
| Previous artifact available, schema compatible | Roll back the unit using the platform's mechanism; verify identity |
| Previous artifact available, schema incompatible | Do not roll back code alone; roll forward or restore the schema with a documented plan |
| Several deployables must roll back together | Use the recorded version matrix and reverse dependency order |
| Rollback target missing | Stop the rollout, restore or rebuild from the recorded commit, and require a forward fix |
| Rollback executed but traffic still hits new version | Check routing, cache, CDN and session affinity |
| Rollback itself fails | Escalate to incident response; freeze changes and preserve evidence |

Rollback execution belongs to `reliability-rollback`; this reference defines what must exist before it is attempted.

## Unsafe recovery actions

Avoid unless the owner explicitly approves:

- Redeploying every service to "reset" a mixed state.
- Re-running a destructive migration to make it "take".
- Restoring a database snapshot over production without a data-loss assessment.
- Reusing a tag or overwriting an artifact digest.
- Disabling a contract check or authorization rule to let old and new coexist.
- Deploying from a developer machine or a dirty tree.
- Sharing a production credential with a staging job to unblock a rollout.

## Reporting

State:

- environment and artifact identity per deployable;
- the version matrix before and after the failure;
- the migration revision and which versions support it;
- the contract or configuration that failed;
- the rollback target and whether it is compatible;
- what was not verified and who owns the next decision.

Never claim a deployment, migration, promotion or rollback succeeded without evidence from the target environment.

## Sources

- The Twelve-Factor App, *Build, release, run* (accessed 2026-12-08): https://12factor.net/build-release-run — immutable release and separation of stages.
- The Twelve-Factor App, *Dev/prod parity* (accessed 2026-12-08): https://12factor.net/dev-prod-parity — environment drift.
- Martin Fowler, *ParallelChange* (accessed 2026-12-08): https://martinfowler.com/bliki/ParallelChange.html — expand/contract sequencing.
- Google SRE Workbook, *Canarying Releases* (accessed 2026-12-08): https://sre.google/workbook/canarying-releases/ — partial rollout and abort criteria.
- Kubernetes, *Rolling back a Deployment* (accessed 2026-12-08): https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#rolling-back-a-deployment — revision rollback behavior.
- SLSA, *Specification v1.2* (accessed 2026-12-08): https://slsa.dev/spec/v1.2/ — artifact identity and provenance.
- NIST, *SP 800-218, SSDF 1.1* (accessed 2026-12-08): https://csrc.nist.gov/pubs/sp/800/218/final — release integrity and environment protection.

Recovery mechanics depend on the platform, database and migration tool. Confirm the installed versions before applying a version-specific recovery step.
