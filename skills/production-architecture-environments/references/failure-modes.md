# Failure modes

## When to load this reference

Load when an environment boundary was crossed, a promotion is ambiguous, a monorepo deploy left a mixed state, or a rollback did not restore the expected system.

## Environment and data

| Failure | Symptom | Blast radius | Recovery |
|---|---|---|---|
| Production secret in a lower environment | Staging job authenticates as production | Read and write access to production resources | Stop, revoke, rotate, audit use, remove the reference, scope a new credential. |
| Production data copied down | Real customer rows in a preview database | Privacy and regulatory exposure | Stop, purge under policy, notify the owner, replace with synthetic fixtures, record the incident. |
| Shared database across environments | A staging migration changes production schema | All environments at once | Stop, separate the stores, restore production from backup if needed, and re-sequence the migration. |
| Network path to production | Lower environment reaches a production admin plane | Unexpected writes or data reads | Deny egress, separate private endpoints, test the negative direction, and review access logs. |
| Identity trust too broad | Another repository or branch assumes the deploy role | Unauthorized deploys | Tighten the trust policy to repository, branch and environment, revoke sessions, audit deployments. |
| Standing CI keys | A long-lived token deploys anywhere | Full compromise if leaked | Migrate to short-lived federation, remove the key, audit its use, rotate anything it touched. |
| Environment drift | A console edit changes behavior | One environment silently differs | Capture the effective difference, fold it into version control or register it with an owner and expiry. |

## Monorepo and artifacts

| Failure | Symptom | Blast radius | Recovery |
|---|---|---|---|
| Missing affected deployable | A consumer runs an old shared library | One or more apps stale or incompatible | Fix reverse-dependency mapping, redeploy consumers, add a shared-change selection test. |
| Rebuild per environment | Staging and production bytes differ | Staging evidence is invalid | Promote the tested digest, remove the rebuild step, re-verify identity. |
| Mutable tag promoted | Production runs different bytes | Unknown | Freeze, identify the tested digest, promote it, remove the tag path. |
| Provenance unverified | Artifact origin unknown | Supply-chain risk | Block promotion, rebuild from a trusted pipeline, verify attestation, record the gap. |
| Cache poisoning | A stale or wrong artifact is reused | Multiple apps | Invalidate the cache, rebuild, compare digests, review cache access. |
| Partial publish | Some packages or apps released, others not | Mixed versions | Record the matrix, verify compatibility, complete forward or roll back the unit and dependents. |
| Artifact retention expired | No rollback target | Rollback impossible | Restore from the store or rebuild from the recorded commit, and define a forward fix. |

## Promotion and rollback

| Failure | Symptom | Blast radius | Recovery |
|---|---|---|---|
| Missing approval | Anyone can deploy production | Policy bypass | Add protection, remove bypass, review who retained access, audit recent deploys. |
| Wrong environment targeted | Production command run against staging or the reverse | Data or availability | Stop, name the actual target, restore the correct environment, add an environment assertion. |
| Mixed contract during rollout | New provider, old consumer, requests fail | Part of the user base | Stop, verify the compatible window, deploy the missing side or restore the provider. |
| Migration before code | New schema, old code cannot read or write | Data errors | Roll forward with a compatible code version or restore the schema from the documented plan. |
| Code before migration | New code expects a missing column | Deploy failures | Apply the expand step, verify, resume; do not restart repeatedly. |
| Rollback against migrated schema | Old code starts but errors on data | Worse than the original failure | Stop, assess schema compatibility, choose forward fix or data restore with approval. |
| Blind redeploy | "Redeploy everything" erases the version matrix | Unknown | Freeze, recover the matrix from deploy markers, then decide. |

## Diagnosis order

1. Environment identity: which environment is actually targeted?
2. Artifact identity: which digest is running, and is it the tested one?
3. Isolation boundary: which configuration, data, credential, identity or network is shared?
4. Selection: which deployables should have shipped?
5. Protection: was the gate present and was it bypassed?
6. Schema state: which migration revision is live, and what does the old code expect?
7. Rollback availability: is there a target, and is it compatible?

Do not begin by redeploying everything. Preserve evidence first: deploy markers, version matrix, logs with secret values redacted.

## Reporting a blocked task

State the environment, what could not be checked or done, why, the risk that remains, and which access or decision would unblock it. Never present an unrun check as passed.

## Prevention

- Negative tests: a lower identity against production must fail.
- A rendered configuration diff per environment.
- A shared-package selection test.
- Provenance verification at promotion.
- Protection rules with no silent bypass.
- Retention at least as long as the rollback window.
- A restore drill, not only a backup schedule.
