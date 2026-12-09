# Monorepo delivery

## When to load this reference

Load when several applications, services, workers or static sites ship from one workspace and you need to decide what to build, what to deploy, how to identify each artifact and how the per-app environment matrix is recorded.

## Deployable inventory

A package is not automatically a deployable. Classify each workspace project:

| Kind | Deployable? | Reason |
|---|---|---|
| Application, service, worker, scheduled job, static site | Yes | Has its own runtime or serving surface. |
| Shared library compiled into consumers | No | Ships inside each consumer's artifact. |
| Shared service with its own runtime | Yes | Own artifact and versioned contract. |
| Type, schema or utility package | No | Build input only. |
| CLI or migration image | Yes, if it runs independently | Separate artifact and lifecycle. |

Record for each deployable: build command, output path, artifact type, registry or store, runtime target and rollback unit.

## Affected selection

The architecture decision is that each deployable owns one artifact and that a shared-package change reaches every consumer. Confirm the workspace's reverse-dependency map covers that, and test it with a shared-package change, not only a leaf change. The selection algorithm, declared task inputs, cache behavior and lockfile handling belong to `monorepo-builds`.

## Ordering and partial failure

Ordering, compatibility sequencing and partial-failure recovery are procedures owned by `monorepo-deployment`. Record only the decisions it needs: the compatibility window between versions that will coexist, which deployables must move together, the rollback unit per deployable and who decides to complete forward or roll back. A partial deploy leaves a version matrix; keep it until the system is fully on the new set or fully restored.

## Artifact identity and provenance

- Build once per deployable per commit. Do not rebuild in each environment; a rebuild makes staging evidence irrelevant.
- Address the artifact by digest or content hash, not a mutable tag.
- Record source commit, build identity, timestamp and inputs. Attach or verify provenance before promotion.
- Keep the artifact in a trusted store with access control and retention.
- Promotion copies the identity between environments; it does not produce new bytes.
- If an artifact cannot be attributed to a trusted build, block promotion rather than guessing.

## Per-app environment matrix

For every environment and deployable:

| Field | Question |
|---|---|
| Exists? | Is this deployable present here? |
| Expected artifact | Which digest or version is current? |
| Configuration source | Which file, parameter store or secret reference? |
| Data store | Which database, bucket or queue, and is it synthetic? |
| Identity | Which deploy identity, and what can it reach? |
| Dependencies | Which other deployables must be present and at what compatibility? |
| Health check | What proves this unit started and serves? |
| Protection | Which approval and branch rules apply? |
| Rollback unit | What is restored, and with which schema revision? |
| Observability | Which dashboard, alert route and deploy marker? |

A cell that is empty is a decision, not an accident. Write "not deployed" or "not applicable" rather than leaving it blank.

## CI resources and caching

- Build only affected deployables, but keep one required aggregate result so a skipped job cannot look like success.
- Cache keys must include the lockfile and task inputs; a poisoned or stale cache can ship wrong artifacts.
- Set concurrency so two production deploys of the same deployable cannot overlap.
- Retain artifacts for at least the rollback window, then expire them deliberately.

## Verification checklist

- The deployable list is complete and each artifact identity can be read back from its environment.
- A shared-package change selects every consumer in a test run.
- Promotion uses the same digest that staging tested.
- The environment matrix has no unexplained empty cell.
- Previous artifact and schema revision are recorded per deployable.
- A partial-failure plan exists and names the decision owner.
