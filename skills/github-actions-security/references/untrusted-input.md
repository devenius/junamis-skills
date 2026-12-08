# Untrusted input and script injection

## When to load this reference

Load when a workflow interpolates event data, comments, branch names, commit messages, dispatch inputs or matrix values into a shell, when you suspect command injection, or when you are designing a workflow that reacts to public contributions.

## Why interpolation is dangerous

Expressions inside `run:` are substituted into the script before the shell parses it. A value containing quotes, semicolons, backticks, `$()`, newlines or shell metacharacters becomes part of the command. Quoting the expression is not enough; the value must never be spliced into the script text at all.

The same problem applies to composite action inputs that are later interpolated into shell, to `github-script` code that builds strings, and to tools that receive a value through an argument they later evaluate.

## Sources of attacker-controlled data

| Context | Who can influence it | Typical path |
|---|---|---|
| `github.event.pull_request.title`, `.body` | Anyone who can open a pull request | Shell step, comment bot, labeler |
| `github.event.pull_request.head.ref`, `github.head_ref` | Pull request author | Branch name used in a command or path |
| `github.event.issue.title`, `.body` | Anyone who can open an issue | Triage or labeling workflow |
| `github.event.comment.body`, `github.event.review.body` | Anyone who can comment or review | Slash-command bots |
| `github.event.discussion.title`, `.body` | Discussion participants | Notification or moderation workflow |
| `github.event.commits.*.message`, `github.event.head_commit.message` | Commit author | Changelog or notification step |
| `github.event.pages.*.page_name` | Wiki or Pages contributor | Documentation automation |
| `github.event.workflow_run.head_branch` | Triggering workflow's ref | Post-processing workflow |
| `inputs.*` on `workflow_dispatch` or `workflow_call` | Dispatcher or caller | Build, deploy or release parameters |
| `matrix.*` from `fromJSON` | Earlier job or repository data | Dynamic matrix jobs |
| `github.actor`, `github.repository_owner` | Constrained character set, still not shell-safe | Any command construction |
| Environment variables set from the above | Same as their source | Anything that re-parses them |

Treat every value as hostile until it has been validated against a strict allowlist and used without shell interpretation.

## Safe patterns

### Intermediate environment variable

```yaml
- name: Check title
  env:
    TITLE: ${{ github.event.pull_request.title }}
  run: |
    if [[ "$TITLE" =~ ^[a-z0-9-]+$ ]]; then
      printf '%s\n' "accepted"
    else
      printf '%s\n' "rejected"
      exit 1
    fi
```

The expression is stored in memory and expanded by the shell as a variable, not parsed as script text. Quote the variable to avoid word splitting and globbing.

### Action input

Prefer a JavaScript action that receives the value through `with:` and handles it as data. The action never generates a shell script from the value.

### `github-script`

Read the value from `context` and pass it as an argument to an API call. Do not build a shell command, `eval` a string or interpolate it into a template that is later executed.

### Allowlist validation

For dispatch inputs, validate against an explicit set. A `choice` input limits the UI but the workflow must still reject an unexpected value if the workflow can be called by another workflow or the API.

## Dangerous patterns to remove

| Pattern | Problem |
|---|---|
| `run: echo "${{ github.event.pull_request.title }}"` | The title is inserted into the script before parsing; quotes do not protect it. |
| `run: git checkout ${{ github.head_ref }}` | A crafted branch name becomes shell arguments or a command. |
| `run: ./script.sh ${{ inputs.target }}` | The input can add flags, paths or commands. |
| `eval "${{ ... }}"` | Direct evaluation of attacker text. |
| `bash -c "${{ ... }}"` | Re-parses the value as a command. |
| Building a JSON or YAML document by string concatenation | Injection into the parser, not only the shell. |
| Passing untrusted text to a tool that evaluates it (`sh -c`, template engines, regex from input) | Execution or denial of service outside the shell. |

## Review procedure

1. Enumerate every `${{ }}` expression in the workflow.
2. Classify each as trusted configuration, repository-controlled or attacker-controlled.
3. For every attacker-controlled value, trace where it goes: `run:`, `with:`, `env:`, a file, a URL, a git ref, an artifact name.
4. If it reaches `run:`, rewrite to `env:` plus a quoted variable, or move the logic into an action.
5. If it reaches a path or ref, validate against a strict pattern and reject anything else.
6. If it reaches a URL or API, encode it and constrain the host and scheme.
7. Search the diff and repository for the same value used elsewhere; one fixed workflow does not fix a shared action.

## Detection limits

- `actionlint` can flag some unsafe expression uses and shellcheck issues; it is not exhaustive.
- CodeQL for Actions can detect tainted flows into `run:`; enable it where available.
- OpenSSF Scorecard reports dangerous workflow patterns, not every data flow.
- A clean scan never proves the absence of injection. Record the manual trace.

## Incident response for a suspected injection

1. Stop the workflow or disable the trigger.
2. Preserve run logs and the event payload; do not delete evidence.
3. Identify which secrets and token scopes the job could read.
4. Revoke and rotate every reachable credential; assume the runner was compromised if it was self-hosted.
5. Audit repository, package, release and cloud writes from the run window.
6. Fix the data flow, add a regression test or lint rule, and re-review sibling workflows.

Never paste a suspected secret into a ticket, chat or scanner. Report only its location and type.

## Sources

- GitHub Docs, *Secure use reference* — script injection and intermediate environment variables. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
- GitHub Security Lab, *Untrusted input* — injection examples and mitigations. https://securitylab.github.com/resources/github-actions-untrusted-input/ — accessed 2026-12-08.
- GitHub Docs, *Workflow syntax for GitHub Actions* — `env`, `run` and expression contexts. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- OpenSSF Scorecard, *Dangerous-Workflow* — risky workflow patterns. https://github.com/ossf/scorecard/blob/main/docs/checks.md — accessed 2026-12-08.
