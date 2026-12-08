# Reuse, expressions and debugging

## When to load this reference

Load when you are factoring repeated YAML into a reusable workflow or composite action, writing an expression that does not behave as expected, or diagnosing a run whose log does not identify the cause. Reuse is a contract design problem; debugging is an evidence problem.

## Reusable workflow contract

A reusable workflow is a full workflow file in `.github/workflows` (subdirectories are not supported) whose `on` includes `workflow_call`. It is called at job level:

```yaml
jobs:
  call-tests:
    uses: ./.github/workflows/tests.yml
    with:
      node-version: "24"
    secrets:
      registry-token: ${{ secrets.REGISTRY_TOKEN }}
```

The called workflow declares the contract:

```yaml
on:
  workflow_call:
    inputs:
      node-version:
        type: string
        required: true
    secrets:
      registry-token:
        required: true
    outputs:
      version:
        value: ${{ jobs.test.outputs.version }}
```

| Element | Rule |
|---|---|
| Inputs | `type` is required (`boolean`, `number`, `string`); a caller passing an undeclared input fails. |
| Secrets | Declared under `on.workflow_call.secrets`; pass by name or use `secrets: inherit`. |
| Outputs | Must map a job output; a step output must first become a job output. |
| Permissions | The caller can maintain or reduce permissions; the called workflow cannot elevate them. |
| Nesting | At most ten workflow levels; loops are not allowed. |
| Environment | The called workflow sets `environment` on its own job; the calling job cannot set it for a reusable workflow. |
| Cache | `cache-mode` propagates from caller to called workflow and can only be tightened by an explicit caller limit. |

Same-repository references use `./.github/workflows/file.yml` or `$/.github/workflows/file.yml` (the `$/` form is not available on GitHub Enterprise Server) and resolve to the caller's commit. Cross-repository references use `owner/repo/.github/workflows/file.yml@ref` and should use a full commit SHA, not a branch.

Nested secrets are not forwarded automatically. In A → B → C, C receives only what B explicitly passes; `secrets: inherit` at the first hop does not propagate to the second.

## Composite action contract

A composite action is an action directory with `action.yml`:

```yaml
runs:
  using: composite
  steps:
    - run: ${{ github.action_path }}/setup.sh
      shell: bash
```

| Element | Rule |
|---|---|
| `runs.using` | Must be `composite`. |
| `runs.steps` | Each `run` step needs a `shell`. |
| Inputs | Read from the `inputs` context; a composite action does not automatically receive `INPUT_*` variables. |
| Secrets | A composite action has no `secrets` context; pass sensitive values as inputs from the caller. |
| Path | Use `github.action_path` or `GITHUB_ACTION_PATH` to reach files shipped with the action. |
| Outputs | Map step outputs with a `value`; the result is a string. |
| Authority | Runs with the caller job's token and workspace; it is not a permission boundary. |

## Which shape

| Need | Reusable workflow | Composite action |
|---|---|---|
| Share whole jobs with their own runner | Yes | No |
| Set an environment or approval gate | Yes, inside the called workflow | No |
| Share a few setup steps in one job | Possible but heavy | Yes |
| Reduce permissions for the shared unit | Yes, within the caller's limit | No |
| Hide secrets from the shared unit | Yes, pass only named secrets | Only by passing inputs; the caller still holds the secret |
| Reuse across repositories | Yes, with a pinned ref | Yes, with a pinned ref |

Do not use a reusable workflow to launder a permission problem. If the called workflow needs more authority than the caller, the design is wrong; permissions can only stay the same or shrink.

## Expressions that commonly misbehave

| Symptom | Likely cause | Check |
|---|---|---|
| `if` always false | Wrong context or string type | Context availability, property path, `fromJSON` for booleans. |
| Empty path or name | Undefined property returns empty string | Spelling, event payload shape, fallback with `||`. |
| Matrix has zero jobs | Empty `fromJSON` output | Producer output, JSON validity, `needs` ordering. |
| Numeric comparison wrong | Loose equality and string coercion | `fromJSON` to a number; quote the expected string. |
| Cache key identical across OSes | Missing `runner.os` | Key composition. |
| Secret missing in a called workflow | Not declared or not passed | `on.workflow_call.secrets`, caller `secrets`, nested hop. |

Expression rules worth remembering:

- Strings use single quotes inside `${{ }}`; a literal single quote is doubled (`''`). Double-quoted strings inside the expression are an error.
- Comparisons ignore case for strings and coerce mismatched types to numbers. Objects and arrays are equal only when they are the same instance.
- `steps.<id>.outputs.<name>` is a string. Use `fromJSON` for arrays, objects, booleans and numbers.
- `hashFiles` is relative to `GITHUB_WORKSPACE` and returns `''` when no file matches.
- A job or step `if` without a status function has an implicit `success()`. Use `failure()`, `always()` or `!cancelled()` explicitly when the default is wrong.
- `always()` can hang if it waits on a step that never ran successfully; `!cancelled()` is usually the safer cleanup condition.
- `toJSON` is for diagnostics; do not log a whole context that may contain a token.

## Debugging ladder

1. **Read the run summary.** Identify event, ref, SHA, attempt, conclusion and the first failing job. Do not start from the last red line.
2. **Open the failing step.** Check the exit code and the last meaningful output before the error. A dependency install failure often surfaces later as "command not found".
3. **Compare with the last green run.** Diff the workflow file, action refs, lockfile, runner image and inputs.
4. **Check the environment.** Runner label, image, architecture, tool versions, network and available disk.
5. **Check permissions and secrets.** A 403, an empty token or an authentication failure is an authority problem, not a syntax problem.
6. **Enable debug logging when needed.** Set `ACTIONS_STEP_DEBUG` or `ACTIONS_RUNNER_DEBUG` as a repository secret or variable, then re-run with debug logging. `runner.debug` can gate extra diagnostic steps.
7. **Use a step summary for structured evidence.** Write test counts, artifact names and digests to `$GITHUB_STEP_SUMMARY`; do not rely on a scrollback search.
8. **Reproduce narrowly.** Run the same command locally or on a scratch branch with the same toolchain. Do not change a required check to make the symptom disappear.
9. **Record the unverified part.** If the failure depends on a remote service, a secret or a runner you cannot inspect, say so and name the owner.

Never enable shell tracing (`set -x`) around a command that handles a secret. If a secret appears in a log, stop, report the location and type, and route the response to `security-secrets`.

## Checklist

- A reusable workflow declares typed inputs, named secrets and mapped outputs.
- The caller's permissions are at least as broad as the called workflow needs and no broader than necessary.
- Nested workflows re-pass the secrets they need.
- A composite action declares `runs.using: composite`, a `shell` for each `run`, and inputs instead of a `secrets` context.
- External actions are pinned to a full commit SHA or a lockfile; external reusable workflows are pinned to a full commit SHA because the lockfile does not cover them.
- Expressions use the right context, quote strings and convert types explicitly.
- Debug logging is temporary and does not expose secrets.
- The failing run's evidence is recorded before the fix is attempted.

## Sources

- GitHub, *Reuse workflows*, living. https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows — accessed 2026-12-08.
- GitHub, *Metadata syntax*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax — accessed 2026-12-08.
- GitHub, *Contexts reference*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/contexts — accessed 2026-12-08.
- GitHub, *Evaluate expressions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/expressions — accessed 2026-12-08.
- GitHub, *Enabling debug logging*, living. https://docs.github.com/en/actions/how-tos/monitor-workflows/enable-debug-logging — accessed 2026-12-08.
