# Security triage

## Findings

| Finding | Location | Decision | Evidence |
|---|---|---|---|
| Credential assignment in a committed env file | `config/deploy.env` | Real finding, fixed | The value was a synthetic deploy token, but a committed credential is the defect. The file now contains `replace-me` and the scan is clean. |

No finding was suppressed. The scan has no allowlist entries.

## Noise versus real

The scanner matches key names such as `*_TOKEN` with a 16+ character value. It
does not match documentation that names a key without a value, and it skips
values that are explicit placeholders (`replace-me`, `changeme`, `example`,
`fake`, `dummy`).

## Limits

- The scan covers the working tree, not Git history, tags or forks.
- It is a pattern scan, not a vulnerability database.
- No dependency advisory scan ran: there are no registry dependencies and no
  network access.
