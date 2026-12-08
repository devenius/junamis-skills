# Events, filters, jobs and matrices

## When to load this reference

Load when you are choosing a trigger, debugging a workflow that does not run, building a `needs` graph, or designing a matrix and concurrency policy. Use it with the current workflow file open; event and filter semantics are easy to misread from a summary.

## Event selection

| Event | Creates a run when | Default branch needed | Ref behavior |
|---|---|---|---|
| `push` | A commit is pushed to a matching branch or tag | No | Branch or tag ref that was pushed |
| `pull_request` | A pull request is opened, synchronized or reopened by default | No | Merge ref `refs/pull/<n>/merge` |
| `pull_request_target` | A pull request activity occurs | Workflow must exist on the base branch | Base branch ref; privileged token and secrets |
| `merge_group` | A pull request enters a merge queue with `checks_requested` | No | Merge-group ref and SHA |
| `schedule` | The cron matches | Workflow must exist on the default branch | Latest default-branch commit |
| `workflow_dispatch` | A user triggers it | Workflow must exist on the default branch | Selected ref |
| `workflow_call` | A caller invokes the reusable workflow | No | Caller's commit for a local reference |
| `workflow_run` | A named workflow completes or is requested | Workflow must exist on the default branch | Default branch; the triggering run is in the payload |
| `release` | A release is published, created, edited or deleted by activity type | No | Release tag |
| `repository_dispatch` | An external call posts a matching event type | Workflow must exist on the default branch | Default branch |

Do not use `pull_request_target` to "get secrets on a pull request". It runs base-branch code with elevated trust; checking out the fork head turns it into a privileged execution of attacker code. `actions/checkout` v7 blocks fork-head checkout in this event unless `allow-unsafe-pr-checkout` is set, but the safe design is to keep fork code in an unprivileged workflow.

## Filters

| Filter | Applies to | Rule |
|---|---|---|
| `branches` / `branches-ignore` | `push`, `pull_request`, `pull_request_target`, `merge_group`, `workflow_run` | Match the ref name; cannot use both forms for the same event. |
| `tags` / `tags-ignore` | `push` | Match tag names; when only tags are defined, branch pushes do not trigger. |
| `paths` / `paths-ignore` | `push`, `pull_request`, `pull_request_target` | Match changed files; not evaluated for tag pushes. |
| `types` | Events with activity types | Only the listed activity types trigger. |
| `workflows` | `workflow_run` | Match the triggering workflow name. |

Rules that cause most surprises:

- Branch and path filters are ANDed. A workflow with `branches: [main]` and `paths: ['src/**']` runs only when both match.
- Include and exclude patterns for one filter are ordered. A later `!pattern` excludes an earlier match; a later positive pattern can include it again. At least one positive pattern is required.
- A filtered-out workflow leaves its required check pending. That blocks a pull request that requires it; it does not silently pass.
- Path filtering uses a two-dot diff for pushes and a three-dot diff for pull requests. A push over 1,000 commits, or a diff that times out, always runs; a diff over 3,000 files can miss a match outside the first 3,000 returned.
- A `pull_request` run does not start while the pull request has a merge conflict. Resolve the conflict first.
- Fork pull requests receive a read-only token and no repository secrets. A first-time contributor may need maintainer approval before workflows run.

## Merge queue

A merge queue needs its own trigger. Add `merge_group` with `types: [checks_requested]` to every workflow that produces a required check; otherwise the queue cannot see the check and the merge fails. The merge-group SHA is not the pull-request head, so do not compare it with a cached head build.

## Schedule and manual dispatch

- Cron is five fields in UTC unless `timezone` is set; the shortest interval is five minutes.
- Scheduled runs use the latest commit on the default branch, not the commit that last changed the workflow.
- `workflow_dispatch` inputs are typed (`boolean`, `choice`, `number`, `environment`, `string`). The workflow must exist on the default branch to appear in the UI.
- Inputs arrive in `inputs`; `github.event.inputs` also exists but converts booleans to strings. Prefer `inputs` for typed decisions.
- A manual input is still untrusted data. Validate it before using it in a path, command or API call.

## Job graph

`needs` is a dependency, not a data channel. A dependent job waits for its dependencies and is skipped when one fails or is skipped, unless its `if` overrides the default status check.

| Pattern | Use | Caution |
|---|---|---|
| `needs: [build, test]` | Fan-in after parallel work | The job still needs an explicit condition if it must run after a failure. |
| `if: ${{ always() }}` | Rare cleanup that must run even after cancellation | Can hang if the cleanup depends on a failed setup step. |
| `if: ${{ !cancelled() }}` | Cleanup or reporting after failure | Preferred over `always()` for most jobs. |
| `if: ${{ failure() }}` | Diagnostic upload | Must include `failure()` explicitly; otherwise the implicit `success()` applies. |
| Job outputs | Small identifiers, versions, booleans as strings | Outputs are strings; use `fromJSON` for arrays and numbers. |

A reusable workflow is called at job level with `uses`; it cannot be a step. A composite action is called at step level. Do not put `uses` for a reusable workflow under `steps`.

## Matrix

```yaml
strategy:
  fail-fast: false
  max-parallel: 4
  matrix:
    os: [ubuntu-latest, windows-latest]
    node: [22, 24]
    exclude:
      - os: windows-latest
        node: 22
    include:
      - os: ubuntu-latest
        node: 26
        experimental: true
```

- The base matrix is the Cartesian product. `exclude` removes exact matches. `include` adds values to matching combinations or creates new combinations when it cannot merge without overwriting.
- `include` entries are considered after the base combinations are formed; an entry that cannot merge without overwriting an original value becomes a new combination.
- `fail-fast` defaults to cancelling other legs when one fails. Set it to `false` when you need every failure; accept the extra cost.
- `max-parallel` caps simultaneous legs. It does not reduce the total job count.
- `continue-on-error` lets the workflow continue, but the job still reports a failure. Do not use it to make a required matrix look green.
- A dynamic matrix from `fromJSON(needs.<job>.outputs.matrix)` must be validated; an empty or malformed output produces zero jobs, and an empty matrix can look like success.
- Add an aggregate job that `needs` the matrix job and checks that every expected leg completed successfully. A matrix is one logical required check.

## Concurrency

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

- The group is case-insensitive. Use `github.workflow` in the name so two workflows do not cancel each other accidentally.
- `cancel-in-progress: true` cancels a running member of the group when a new one arrives. Use it for superseded CI, not for a deploy with partial side effects.
- `queue: max` allows up to 100 pending runs and cannot be combined with `cancel-in-progress: true`. The default `single` keeps at most one pending run.
- FIFO order is based on when a run started waiting, not when it was dispatched, and is not guaranteed.
- `github.head_ref` exists only for pull-request events. Use `github.head_ref || github.run_id` when the workflow handles several events.
- A cancelled job may leave a lock, a partial upload or a remote mutation. Make the job idempotent or exclude it from cancellation.

## Checklist

- The event and activity type match the decision being made.
- Filters cannot skip a required check without leaving it pending.
- Merge queue workflows include `merge_group`.
- `needs` reflects real data or success dependencies.
- The matrix has no accidental gaps; an aggregate job covers every leg.
- Concurrency cancels CI but not an in-flight deploy.
- Manual inputs are typed and validated.
- `pull_request_target` and `workflow_run` are used only with a security review.

## Sources

- GitHub, *Events that trigger workflows*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows — accessed 2026-12-08.
- GitHub, *Workflow syntax*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- GitHub, *Running variations of jobs*, living. https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations — accessed 2026-12-08.
- GitHub, *Control workflow concurrency*, living. https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency — accessed 2026-12-08.
- GitHub, *Contexts reference*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/contexts — accessed 2026-12-08.
- GitHub, *Securely using pull_request_target*, living. https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target — accessed 2026-12-08.
