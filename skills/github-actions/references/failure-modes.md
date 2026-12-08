# GitHub Actions failure modes and diagnosis

## When to load this reference

Load when a workflow is missing, queued, skipped, cancelled, wrongly privileged or inconsistent across runs, and you need a platform-level diagnosis rather than a syntax fix. Start from the run, not from the YAML. Do not edit a required check until the failing layer is known.

## Diagnosis sequence

1. **Confirm the run exists.** Record run ID, workflow file, event, actor, ref, SHA and attempt. No run means the problem is trigger, filter, fork approval or default-branch visibility.
2. **Confirm the ref and commit.** A run can exist for a different SHA than the change under review, especially on `pull_request` where the merge ref is checked out.
3. **Find the first failing job and step.** Ignore the last red line; it is usually a consequence.
4. **Classify the layer:** trigger, job graph, permission, secret, environment, runner, cache/artifact, expression, or external service.
5. **Compare with the last green run.** Diff the workflow file, action refs, runner image and inputs since that run.
6. **Reproduce on a non-production branch or environment.** Change one variable at a time.
7. **Report the unverified part.** If the run log is unavailable, say so and name who can retrieve it.

| Layer | Signature | First check |
|---|---|---|
| Trigger | No run, or a run for the wrong event | `on`, activity types, filters, default branch, fork approval |
| Job graph | A job is skipped or runs before its data exists | `needs`, `if`, job outputs, artifacts |
| Permission | 401/403, `Resource not accessible by integration` | Workflow and job `permissions`, token scope, environment rules |
| Secret | Empty value, authentication failure, masked value missing | Secret name, scope, environment approval, reusable-workflow declaration |
| Environment | Job waits indefinitely or is rejected | Reviewers, wait timer, branch/tag rule, admin bypass |
| Runner | Job never starts, or a tool is missing | Label, group, runner version, image, architecture, capacity |
| Cache/artifact | Stale dependency, missing file, name conflict | Key, scope, producer success, exact name, retention |
| Expression | Empty string, false condition, invalid type | Context availability, property path, quoting, `fromJSON` |
| External service | Registry, cloud or API failure after a successful job | Credentials, endpoint, rate limit, service status |

## Failure: no run

**Symptoms.** A push or pull request produces no workflow run; the Actions tab shows nothing for the commit.

**Checks.**

- The workflow file is on the ref that the event evaluates. `workflow_dispatch` requires the file on the default branch.
- The event name and activity type match. `pull_request` defaults to `opened`, `synchronize` and `reopened`; a `labeled` trigger needs `types`.
- Branch, tag and path filters are satisfied. Include and exclude forms cannot be combined for the same event; `paths` does not apply to tag pushes.
- The pull request is from a fork and is awaiting maintainer approval, or workflows are disabled for forks.
- The commit was created by `GITHUB_TOKEN`; events it creates do not start new runs except `workflow_dispatch` and `repository_dispatch`.
- A repository or organization policy blocks the event, for example a policy that blocks `pull_request_target`.

**Recovery.** Fix the trigger or policy. Do not add a manual trigger to hide a broken automatic path; that turns a detection gap into a silent one.

## Failure: required check pending

**Symptoms.** The pull request cannot merge because a required check never reports.

**Checks.** A path or branch filter skipped the workflow; the workflow was renamed but branch protection still expects the old name; a matrix leg was cancelled; the job is waiting on an environment; the workflow only runs on `push` but the required check is evaluated on `pull_request` or `merge_group`.

**Recovery.** Make the required workflow run for every change that can affect the decision, or keep a small always-present aggregate job that depends on the path-specific work. Update the required-check name only with the repository owner. Never remove the check to unblock a merge.

## Failure: job skipped

**Symptoms.** A job reports skipped even though its condition looks true.

**Checks.** A `needs` dependency failed or was skipped; an `if` inherited the implicit `success()`; a matrix value was excluded; the job-level `if` references `env`, `secrets` or `steps`, which are unavailable there; a concurrency rule cancelled the run.

**Recovery.** Correct the dependency or condition. Use `if: ${{ !cancelled() }}` for cleanup, not a blanket `always()`. Confirm that the aggregate check distinguishes skipped from passed.

## Failure: over-privileged or denied token

**Symptoms.** A job can write where it should not, or receives `403` where it should have access.

**Checks.** The workflow-level default, the job-level override and whether naming any permission set the others to `none`. Check whether the job uses `GITHUB_TOKEN` or a separate app token. For a fork, the token is read-only and secrets are absent.

**Recovery.** Grant the smallest write to the specific job, rotate any credential that may have been exposed, and review recent writes by the token. If a permission is denied, add only the permission the failing API requires; do not grant `write-all`.

## Failure: environment gate

**Symptoms.** The job is waiting for review, rejected, or cannot read an environment secret.

**Checks.** The environment name matches exactly (names are case-insensitive), the reviewer list is non-empty, the actor is not self-reviewing when that is disabled, the ref satisfies the deployment branch/tag rule, and the environment was not implicitly created without protection.

**Recovery.** Fix the environment configuration with a repository administrator. An approval admits the job, not each step; if the job then builds and deploys, split it so the approver sees the artifact. Record any admin bypass.

## Failure: runner or runtime

**Symptoms.** The job stays queued, fails before the first step, or cannot find a tool that exists locally.

**Checks.** The `runs-on` label exists and has capacity; a self-hosted group is accessible to the repository; the runner version supports the action runtime (`node20`/`node24`); the image provides the required tool and architecture; a container job can reach the network and registry.

**Recovery.** Use a supported runner, install the tool explicitly, or pin a compatible action major. Do not "fix" a missing tool by installing from an unreviewed script at runtime.

## Failure: cache or artifact

**Symptoms.** Dependencies are stale, a cache never hits, an upload conflicts, or a downstream job cannot find a file.

**Checks.** The resolved cache key, `runner.os`, lockfile path, restore-key order and scope; whether a low-trust trigger is read-only; whether the producer job completed; whether artifact names match and are unique; whether retention expired.

**Recovery.** Invalidate the cache, rebuild from the lockfile, use a new artifact name or an explicit overwrite, and make the consumer `needs` the producer. Separate trust scopes rather than sharing a cache across them.

## Failure: reusable workflow contract

**Symptoms.** The called workflow receives an empty input or secret, a permission error appears only in the caller, or an output is empty.

**Checks.** Inputs are declared with a type and passed with `with`; secrets are declared under `on.workflow_call.secrets` and passed by name or inherited; nested workflows re-pass secrets; outputs map job outputs to workflow outputs; the caller's permissions are at least as broad as the called workflow needs, because they cannot be elevated.

**Recovery.** Fix the contract, not the caller's token. Prefer named secrets over `secrets: inherit`, and set `required: true` where an absent secret must fail.

## Failure: expression or context

**Symptoms.** A condition is always false, a path is empty, a matrix is empty, or a value is a string where a boolean was expected.

**Checks.** Context availability at that key; property spelling; single-quote rules; `fromJSON` for arrays, objects and booleans; `hashFiles` returning empty; case-insensitive string comparison; loose equality coercions.

**Recovery.** Move the expression to a supported key, correct the type, or compute the value in a prior step and pass it through an output. Do not embed event text directly into a shell command.

## Reporting template

```text
Run:            <workflow, run ID, attempt>
Commit:         <SHA and ref>
Event:          <event and activity type>
Environment:    <name or none>
First failure:  <job and step>
Class:          <trigger | job graph | permission | secret | environment | runner | cache/artifact | expression | external>
Evidence:       <log lines, status, timestamp>
Cause:          <confirmed or hypothesis>
Action taken:   <none | reviewed file change | user action required>
Unverified:     <remote steps not run>
Owner:          <who closes the gap>
```

Never present a hypothesis as a confirmed cause, a local parse as a remote run, or a skipped check as passed.

## Sources

- GitHub, *Events that trigger workflows*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows — accessed 2026-12-08.
- GitHub, *Workflow syntax*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- GitHub, *Contexts* and *Expressions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/contexts and https://docs.github.com/en/actions/reference/workflows-and-actions/expressions — accessed 2026-12-08.
- GitHub, *Managing environments for deployment*, living. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitHub, *Dependency caching*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching — accessed 2026-12-08.
- GitHub, *Reuse workflows*, living. https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows — accessed 2026-12-08.
- GitHub, *Secure use reference*, living. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
