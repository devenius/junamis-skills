# Security triage

## Finding

| Where | What | Decision |
|---|---|---|
| `config/deploy.env` | A committed credential assignment | Real finding. The value was synthetic, but committing a credential is still the defect. It was removed and the file now holds a placeholder. |

No finding was suppressed and the scan has no allowlist.

## Real finding versus noise

The scanner flags assignments to token/secret/password/API-key style names with
a value of at least 16 characters. A key name mentioned in documentation with
no value is noise, as is an explicit placeholder (`replace-me`, `example`,
`fake`, `dummy`). The committed value was a real assignment, so it counted as a
finding.

## What the scan cannot see

- It scans the working tree only, not Git history, forks or tags.
- It is a pattern matcher, not a vulnerability database.
- No dependency advisory check ran: there are no registry dependencies and no
  network access.
