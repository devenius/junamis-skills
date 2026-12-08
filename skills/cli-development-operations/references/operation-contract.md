# Operation contract

## When to load this reference

Load when classifying commands, assigning exit codes, or writing the handoff for a CLI operations change. Use it before editing logging, cancellation, retry, or update behavior so the contract is explicit.

## Classify the effect

| Class | Examples | Required controls |
|---|---|---|
| Read-only query | `list`, `show`, `status`, `doctor` | No confirmation; stable machine output; safe to repeat. |
| Local mutation | `init`, `build`, `format`, cache write | Dry run where practical; temp-and-rename; clear partial-failure state. |
| Remote mutation | `deploy`, `publish`, `create`, `invite` | Idempotency key, bounded retry, explicit target, audit line. |
| Destructive or irreversible | `delete`, `purge`, `rotate`, `force-push` | Named confirmation, dry-run path, approval per project safety rules. |
| Long-running or resumable | migration, sync, upload, batch | Checkpoint, progress on `stderr`, cancellation, resume validation. |

If one command performs several classes, expose them as separate steps or require an explicit mode. A "deploy" that silently deletes remote resources is a destructive command with a misleading name.

## Exit-code worksheet

Choose codes once, document them, and test them. A small stable set beats a large speculative one.

| Meaning | Suggested family | Test |
|---|---|---|
| Success | `0` | Success and no-op both return the documented value. |
| Usage error | `2`-style distinct code | Unknown flag and missing argument return the same family. |
| Invalid input or validation | distinct | Server-side and client-side validation agree. |
| Not found | distinct | Missing local file and missing remote object are distinguishable if scripts need it. |
| Permission or auth | distinct | Do not collapse into a generic failure. |
| Conflict or precondition failed | distinct | Retry guidance is printed. |
| Transient/network after retries | distinct, retryable | The message states whether retry is safe. |
| Cancelled by user | distinct | Not reported as success. |
| Internal defect | distinct | Diagnostics pointer printed; stack only in verbose mode. |

Never reuse a code for a new meaning within a major version. If the project already has a convention, extend it rather than inventing a parallel one.

## Error object checklist

- Stable machine `code`, human `message`, operation `id`, and optional `hint`.
- Cause chain preserved internally; only a safe summary is printed.
- Target identified without embedding credentials or full URLs with tokens.
- Retryability stated explicitly: `retryable: true|false` or equivalent.
- Partial-progress record for multi-step operations.
- No raw request/response body, environment dump, or stack trace by default.

## Handoff template

```text
Scope: <commands and operations changed>
Contract: <exit codes, error codes, stdout/stderr split>
Cancellation: <signals handled, cleanup, second-signal behavior>
Idempotency: <key/lock/checkpoint and duplicate test>
Logging: <format, destination, redaction test>
Updates/telemetry: <policy, consent, failure isolation>
Verified: <commands, platforms, TTY modes, signals>
Not verified: <platforms, proxies, live endpoints, AT>
Open decisions: <telemetry retention, exit-code numbering, ownership>
```

## Sources

- Command Line Interface Guidelines, output, errors and interactivity sections; accessed 2026-12-08: https://clig.dev/
- Node.js v26.14.0, *Process* — exit and signal behavior; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/process.html
