# Workflow failure modes and diagnosis

## When to load this reference

Load when a workflow does not trigger, a job is skipped or cancelled, a matrix or cache behaves unexpectedly, an artifact cannot be found, or a reusable/composite action fails only when called. Diagnose from the run summary and the first failing step, not from the last red line.

## Symptom map

| Symptom | First classification | First check |
|---|---|---|
| No run at all | Trigger or policy | Event, activity type, filters, default branch, fork approval, policy. |
| Run exists but for the wrong commit | Ref resolution | Event ref, merge ref, explicit checkout `ref`. |
| Required check pending | Filter or job graph | Workflow skipped, renamed, cancelled, or waiting on an environment. |
| Job skipped | `needs` or `if` | Failed dependency, implicit `success()`, matrix exclude, unavailable context. |
| Matrix leg missing | Matrix expansion | `exclude`, `include`, dynamic JSON, `max-parallel`, `fail-fast`. |
| Cache always misses | Key or scope | Resolved key, `runner.os`, lockfile path, restore keys, branch scope. |
| Cache restores stale content | Key too broad | Dependency identity, toolchain identity, cache poisoning review. |
| Artifact upload fails | Name conflict or size | Duplicate name, retention limit, quota, path. |
| Artifact download fails | Producer or name | Producer success, exact name, `needs`, retention, path. |
| Expression false or empty | Context or type | Availability, spelling, quoting, `fromJSON`. |
| Called workflow gets empty secret | Contract | Declaration, caller pass, nested hop, environment secret. |
| Composite action cannot find a file | Path | `github.action_path`, working directory, checkout. |
| Run cancelled by a newer one | Concurrency | Group, `cancel-in-progress`, queue policy. |
| Job times out | Hang or capacity | Network install, browser test, lock, runner disk. |

## No trigger

Check in this order:

1. **Event name and activity type.** `pull_request` defaults to `opened`, `synchronize` and `reopened`. A `labeled` workflow needs `types: [labeled]`.
2. **Filter match.** Branch and path are ANDed. Include and exclude cannot be combined for the same filter. `paths` does not apply to tag pushes.
3. **Ref existence.** `workflow_dispatch` and some other events require the workflow file on the default branch.
4. **Fork policy.** Fork pull requests get a read-only token and no repository secrets, and may need maintainer approval.
5. **Recursion.** A commit or event created with `GITHUB_TOKEN` does not start a new workflow run, except `workflow_dispatch` and `repository_dispatch`.
6. **Policy.** A repository or organization Actions policy can block an event such as `pull_request_target` without a YAML change.
7. **Syntax.** A workflow with invalid YAML or an invalid key may not appear as a run at all. Parse the file locally.

## Required check pending

A required check is a contract between the workflow and branch protection. It can be pending because the workflow was filtered out, renamed, deleted, cancelled, or is waiting for an environment approval. It can also be pending because the required name refers to a job that no longer exists.

Recovery: make the required workflow run for every change that can affect the decision, or keep a small always-present aggregate job. Rename the check only with the repository owner and update branch protection in the same change. Do not delete the check to unblock a merge.

## Job skipped

A dependent job is skipped when a job in `needs` fails or is skipped, unless its `if` uses a status function. A job-level `if` is evaluated before the job runs and cannot read `env`, `secrets` or `steps`.

| Condition | Behavior |
|---|---|
| No `if` | Implicit `success()`; skipped after a failed dependency. |
| `if: ${{ always() }}` | Runs even after failure or cancellation; can hang on a missing setup step. |
| `if: ${{ !cancelled() }}` | Runs after failure but not after cancellation; preferred for cleanup. |
| `if: ${{ failure() }}` | Runs only after a failure; must include `failure()` explicitly. |
| `if: ${{ steps.x.outputs.y == 'true' }}` | Step outputs are strings; compare as strings or use `fromJSON`. |

Confirm that the aggregate required job fails when a leg is skipped. A skipped leg is not evidence that its tests ran.

## Matrix

| Problem | Cause | Fix |
|---|---|---|
| Fewer jobs than expected | `exclude` removed a combination | Print the expanded matrix or test the combination logic. |
| More jobs than expected | `include` created a new combination | Remember that an include that cannot merge becomes a new entry. |
| Zero jobs | Dynamic matrix is empty or invalid JSON | Validate the producer output and use `fromJSON`; fail on an empty array. |
| One leg cancels the rest | `fail-fast` default | Set `fail-fast: false` when every failure is needed; accept the cost. |
| Too many legs queue | `max-parallel` not set | Cap concurrency or reduce combinations. |
| Aggregate passes with a gap | Aggregate only checks jobs that ran | Require the expected set and fail on missing legs. |

## Cache

Check the resolved key in the log, not the YAML. The log shows the primary key and whether a restore key matched. Then check:

- `runner.os` is in the key; Windows and Linux caches are not interchangeable by default.
- The lockfile path in `hashFiles` matches the repository layout and is not empty.
- The cache scope allows the restore: a pull-request run can read the base and default branch, but not a sibling branch.
- A low-trust trigger is read-only by default; a save can fail without failing the job.
- The cache is immutable. A changed dependency set needs a new key, not an overwrite.
- A suspected poisoned cache should be invalidated and the trust boundary reviewed with `github-actions-security`.

## Artifacts

- **Upload:** unique name, path exists, retention within the repository limit, artifact size within quota.
- **Download:** producer completed, exact name, consumer `needs` the producer, retention not expired, path not overwriting source.
- **Handoff:** a matrix consumer needs one artifact per leg; an aggregate consumer downloads all and fails if any is missing.
- **Digest:** the upload reports a digest; download validates it. A mismatch is evidence of corruption or replacement, not a warning to ignore.
- **Trust:** an artifact from a fork or an untrusted run is data. Do not execute it in a privileged job.

## Expressions

| Mistake | Result | Correction |
|---|---|---|
| `if: github.event.pull_request.merged` | Empty string is falsy | Compare explicitly: `== true` or `== 'true'` as appropriate. |
| Double quotes inside `${{ }}` | Expression error | Use single quotes. |
| `matrix.version == 22` | String/number coercion surprises | Use `fromJSON` or compare consistently. |
| `hashFiles` in job-level `if` | Function unavailable | Compute in a step and pass an output. |
| Job output used as an array | Treated as a string | `fromJSON(needs.job.outputs.value)`. |
| Event title in `run` | Shell injection | Pass through an intermediate environment variable or an action input. |

## Reusable and composite reuse

- A called workflow that receives an empty secret: declare it under `on.workflow_call.secrets`, pass it by name, and set `required: true` when absence must fail. `required` checks that the caller passed it, not that it has a value.
- A permission error only in the caller: the called workflow cannot elevate the caller's permissions. Reduce the need or grant the caller the minimum required.
- An empty output: map the step output to a job output, then to the workflow output. A matrix output is the last successful leg that sets a value.
- A composite action cannot find a script: use `github.action_path` or `GITHUB_ACTION_PATH`, and remember the caller's working directory.
- A composite action's `run` step fails validation: every `run` needs a `shell`.
- A composite action needs a secret: pass it as an input; do not expect a `secrets` context.

## Concurrency and timeouts

- A run cancelled by a newer one: read the group and `cancel-in-progress`. Use `github.workflow` in the group so unrelated workflows do not collide.
- A deploy cancelled mid-flight: inspect the target's actual state before retrying. Prefer a non-cancelling deploy group.
- A job at its timeout: find the hang before raising the limit. Network installs, browser downloads, locks and runner disk are common causes.
- A queue that never starts: check runner availability, group access and concurrency pending limits.

## Reporting template

```text
Run:            <workflow, run ID, attempt>
Commit:         <SHA and ref>
Event:          <event and activity type>
First failure:  <job and step>
Class:          <trigger | job graph | matrix | cache | artifact | expression | reuse | runner | timeout>
Evidence:       <log lines, resolved key, artifact name, status>
Cause:          <confirmed or hypothesis>
Action taken:   <none | reviewed file change | user action required>
Unverified:     <remote steps not run>
Owner:          <who closes the gap>
```

Never call a local YAML parse a remote run, a cache hit a successful build, or a skipped matrix leg a passing test.

## Sources

- GitHub, *Events that trigger workflows*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows — accessed 2026-12-08.
- GitHub, *Workflow syntax*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- GitHub, *Running variations of jobs*, living. https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations — accessed 2026-12-08.
- GitHub, *Control workflow concurrency*, living. https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency — accessed 2026-12-08.
- GitHub, *Dependency caching*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching — accessed 2026-12-08.
- GitHub, *Workflow artifacts*, living. https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts — accessed 2026-12-08.
- GitHub, *Reuse workflows*, living. https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows — accessed 2026-12-08.
- GitHub, *Metadata syntax*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax — accessed 2026-12-08.
