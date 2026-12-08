# Workflow execution model

## When to load this reference

Load when the question is how GitHub turns an event into work: which ref and commit a run sees, why a job got a particular runner, what a job inherits, when a context is available, or whether a reusable workflow or composite action is the right shape. Load it before explaining a failure that spans more than one workflow file.

## Run lifecycle

| Stage | What exists | What to record |
|---|---|---|
| Event | A webhook payload, an actor and a ref | Event name, activity type, actor, ref, SHA and whether the ref exists on the default branch. |
| Run | One workflow file resolved at a ref | Workflow path, run ID, attempt, event, head SHA and conclusion. |
| Job | A unit queued for a runner label or group | Job ID, `runs-on`, `needs`, `if`, permissions, environment and matrix values. |
| Step | An action or shell process inside the job | Step name, action ref, exit code, duration and log lines around the first failure. |
| Runner | The machine or container that executes the job | Hosted image or self-hosted group, OS, architecture, runner version and whether it is ephemeral. |

A re-run is a new attempt of the same run, not a new commit. Compare the attempt number and the commit before treating a re-run as evidence.

## Refs, SHAs and checkout

| Event | `GITHUB_REF` | `GITHUB_SHA` | Practical consequence |
|---|---|---|---|
| `push` to a branch | `refs/heads/<branch>` | Pushed commit | The run represents the branch tip at trigger time. |
| `push` of a tag | `refs/tags/<tag>` | Tagged commit | Path filters are not evaluated for tag pushes. |
| `pull_request` | `refs/pull/<n>/merge` | Merge commit | CI tests the merged result by default; head-only testing must request `github.event.pull_request.head.sha`. |
| `pull_request_target` | Base branch ref | Base branch commit | The workflow comes from the base branch; fork code is not checked out unless explicitly requested. |
| `merge_group` | Merge-group ref | Merge-group SHA | The run validates the queued merge, not the pull-request head. |
| `workflow_dispatch` | Selected ref | Selected ref commit | The workflow file must exist on the default branch for the UI to offer it. |
| `workflow_run` | Default branch | Default branch commit | The triggering run is described in `github.event.workflow_run`; its artifacts are untrusted. |

`actions/checkout` defaults to the ref that triggered the run. Set `ref` and `fetch-depth` deliberately, and set `persist-credentials: false` when later steps do not need to push with the job token. A shallow clone can break versioning, changelog or `git describe` steps that need history.

## Runner selection

| Need | Default | Trade-off |
|---|---|---|
| Standard Linux build | GitHub-hosted Ubuntu image | Simple and ephemeral; image contents and labels move. |
| Reproducible OS | A specific hosted image label | Less drift, but the label is retired eventually. |
| Special hardware or network | Self-hosted runner group | Required for private network access; not ephemeral unless designed that way. |
| Untrusted public code | GitHub-hosted runner | Self-hosted runners can be persistently compromised by fork code. |
| ARM or GPU | Hosted or self-hosted offering that provides it | Verify tool availability and cost before designing the matrix. |

A label selects a pool, not a machine. `ubuntu-latest` is a moving label; the runner image and preinstalled tools can change without a workflow edit. Check the job's actual runner image in the log when a tool appears or disappears.

## Context availability and evaluation

Contexts are evaluated at specific points. Common restrictions:

- `run-name` and workflow-level `concurrency` accept `github`, `inputs` and `vars`; they cannot read `secrets`.
- Job-level `if` accepts `github`, `needs`, `vars` and `inputs`; it cannot read `secrets`, `env` or `steps`.
- Step-level `if`, `with`, `env`, `run` and `timeout-minutes` can read `steps`, `runner`, `matrix` and `job` in addition to the job-level contexts.
- `hashFiles` is available only in step-level keys, not in job-level `if` or `concurrency`.
- `jobs` is available only inside a reusable workflow; a caller reads outputs through `needs.<job_id>.outputs`.

When an expression returns an empty string, check availability first, then property spelling, then whether the value is a JSON string that needs `fromJSON`.

## Reusable workflow or composite action

| Question | Reusable workflow | Composite action |
|---|---|---|
| What is shared? | Whole jobs, including runner and environment | A sequence of steps inside the caller's job |
| Where does it live? | `.github/workflows/*.yml` with `on.workflow_call` | An action directory with `action.yml` and `runs.using: composite` |
| How is it called? | `jobs.<id>.uses` | `steps[*].uses` |
| Can it change permissions? | It can maintain or reduce the caller's permissions, not elevate them | It uses the caller job's token as-is |
| How do secrets arrive? | Declared under `on.workflow_call.secrets`, passed by name or inherited | Not through a `secrets` context; pass values as inputs |
| Can it set the environment? | Yes, on a job inside the called workflow | No; the caller's job owns the environment |
| Nesting | Up to ten workflow levels | Composite actions can call other actions, subject to normal limits |

Choose a reusable workflow when the unit of reuse has its own authority or environment. Choose a composite action when the unit is "these steps, in this job". A composite action is not a security boundary; it runs with the caller's token and workspace.

## Environment gate model

A job with `environment:` produces a deployment record and must satisfy the environment's protection rules before it runs or reads environment secrets. Protection rules include required reviewers, a wait timer, deployment branch/tag rules and custom rules. Approval admits the job, not each step.

| Rule | What it proves | What it does not prove |
|---|---|---|
| Required reviewers | A named human or team approved this job | That the artifact is the reviewed one |
| Wait timer | A delay elapsed | That anyone reviewed the change |
| Deployment branch/tag rule | The ref is allowed | That the workflow itself is trustworthy |
| Environment secret scope | The secret is released only after rules pass | That the job cannot leak it |
| Prevent self-review | The triggering actor cannot approve their own run | That another reviewer understood the change |

Environment names are case-insensitive. A workflow that references a missing environment can create it implicitly; the new environment has no protection until an administrator configures it. Verify the environment exists and is protected before treating `environment:` as a gate.

## Sources

- GitHub, *Workflow syntax for GitHub Actions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- GitHub, *Events that trigger workflows*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows — accessed 2026-12-08.
- GitHub, *Contexts reference*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/contexts — accessed 2026-12-08.
- GitHub, *Reuse workflows*, living. https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows — accessed 2026-12-08.
- GitHub, *Metadata syntax*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax — accessed 2026-12-08.
- GitHub, *Managing environments for deployment*, living. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
