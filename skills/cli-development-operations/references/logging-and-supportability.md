# Logging and supportability

## When to load this reference

Load when designing log output, redaction, update checks, telemetry, a diagnostics command, or a support bundle. Load before adding any new field to logs or a bug-report template.

## Stream contract

| Stream | Content | Must never contain |
|---|---|---|
| `stdout` | Primary result; machine document in machine mode | Progress, warnings, banners, stack traces |
| `stderr` | Human status, warnings, errors, progress | Primary result that a script parses |
| Log file | Detailed events for support, when enabled | Secrets, full payloads, unbounded data |
| Diagnostics bundle | Version, platform, config source names, redacted errors | Tokens, cookies, env values, user files |

When `--json` is active, emit exactly one document on `stdout`. Any human-readable explanation belongs on `stderr`. Test with a parser, not by eyeballing.

## Event schema

Use a small stable schema for machine logs:

| Field | Required | Note |
|---|---|---|
| `timestamp` | yes | RFC 3339 UTC or the project's documented format. |
| `level` | yes | Stable enum; do not localize. |
| `event` | yes | Short stable name, not a prose sentence. |
| `operationId` | when applicable | Correlates all events for one invocation. |
| `command` | yes | Command path without user arguments. |
| `durationMs` | for completed steps | Measured, not estimated. |
| `errorCode` | on failure | Matches the CLI error taxonomy. |
| `fields` | optional | Allowlisted, typed, bounded. |

Do not put free-form user content into `event`. Log field names and lengths when the value is sensitive.

## Redaction checklist

- Authorization headers, cookies, API keys, tokens, passwords, private keys.
- URLs with embedded credentials or signed query parameters.
- Home directory paths, usernames, hostnames, and internal domain names when policy requires.
- File contents, request/response bodies, SQL, and environment maps.
- Personal data: email, phone, address, IP, stable device or user identifiers.
- Command-line arguments, which may contain secrets even when flags are discouraged.

Apply redaction at the sink so every caller benefits. Add a synthetic canary such as a fake token and assert it never appears in output, logs, crash reports, or the diagnostics bundle.

## Error message shape

```text
error: <what failed> (<stable code>)
  target: <safe target identifier>
  cause: <short cause>
  next: <one actionable step>
  details: <log path or --verbose>
```

Keep the actionable line visible on a narrow terminal. Do not print a wall of context before the error. For multiple validation errors, group under one header and list the fields.

## Update and version checks

| Decision | Safe default |
|---|---|
| When to check | After the requested command completes, or on an explicit `update --check`. |
| Consent | Opt-in, or disclosed and disableable; never silent execution. |
| Frequency | Cached for a bounded interval; no check on every invocation. |
| Network failure | Non-fatal and silent unless verbose. |
| Verification | Signature or checksum over the artifact before install or execution. |
| Channels | Stable by default; prerelease requires explicit selection. |
| Pinning | A pinned version must suppress replacement. |
| Offline | Detect and skip; document the behavior. |

`--version` must be deterministic and offline. Print the tool version, and optionally commit and build date, from a single source of truth. Do not perform a network check as a side effect of `--version`.

If the project uses Commander 15.1.0, `.version()` adds `-V, --version` by default; confirm the installed framework and the project's chosen flags rather than assuming this default.

## Telemetry checklist

- Purpose stated in user-facing documentation.
- Opt-in or explicit consent, with a persistent opt-out.
- No secrets, arguments, file paths, hostnames, or stable identifiers.
- Aggregate counters and coarse platform buckets only.
- Payload size and retention bounded.
- Endpoint authenticated where appropriate; TLS verified.
- Failure isolated: telemetry never changes the command result.
- A way to inspect what would be sent before enabling.
- Deletion or expiration policy documented.

If any item cannot be satisfied, do not ship telemetry; use local diagnostics the user chooses to share.

## Diagnostics command

`doctor` or `diagnose` should print:

1. Tool version, commit, build date, and install channel.
2. OS, architecture, libc where relevant, runtime version, and package manager.
3. Config file paths and which layer supplied each effective value, with secret values replaced by `<redacted>`.
4. Feature flags and environment variables that change behavior, by name.
5. Network reachability results with bounded timeouts and no credentials.
6. Last N redacted errors with operation IDs.
7. A statement of what was omitted.

Make the output stable enough to diff between two machines. Provide `--json` for support tooling and `--redact` or redaction by default.

## Sources

- Command Line Interface Guidelines, output, errors and documentation; accessed 2026-12-08: https://clig.dev/
- Node.js v26.14.0, *Process* — `stderr`, warnings and exit behavior; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/process.html
- Commander.js 15.1.0 README — version option and help behavior; accessed 2026-12-08: https://github.com/tj/commander.js
