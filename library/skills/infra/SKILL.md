---
name: infra
version: "1.0.0"
idempotent: false
description: Use when a project needs Docker, compose, or infrastructure-as-code changes. Produces reviewable configuration and stops before any apply, deploy, or cloud mutation.
---

# infra

Use when a project needs Docker, compose, or infrastructure-as-code changes. Produces reviewable configuration and stops before any apply, deploy, or cloud mutation.

## Steps

1. Detect the existing container and IaC conventions.
2. Write the smallest change that fits those conventions.
3. Pin image and provider versions where the project does.
4. Keep credentials in the platform secret store, never in the file.
5. Show the exact apply or deploy command and stop.

## Rules

- Never run apply, destroy, deploy, or a cloud mutation.
- Never put a credential in a committed file.
- Do not change a shared environment without the user naming it.
- Prefer a reproducible, pinned configuration.

## Finish

```yaml
agent: infra
job: infra task
status: complete
artifacts: []
findings: []
decisions_owed: []
next: orchestrator
```
