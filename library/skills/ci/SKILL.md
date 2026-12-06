---
name: ci
version: "1.0.0"
idempotent: false
description: Use when the project needs a CI pipeline or a change to an existing one. Adds build, test, lint, and release checks to the project's CI system, pins actions, and keeps secrets out of the workflow. Never deploys or publishes.
---

# ci

Design and change CI pipelines without deploying.

## Steps

1. Detect the CI system and the project commands from the repo.
2. Map the required checks: install, build, typecheck, lint, test, and packaging.
3. Write or update the pipeline with pinned action versions and least privilege.
4. Keep secrets out of the file; reference them only through the CI secret store.
5. Run the pipeline locally where possible. A real run needs the user.
6. Return the changed files and the checks that still need a remote run.

## Rules

- Never add a deploy, publish, tag, or release step to a CI change.
- Never put a token in the repository.
- Pin third-party actions to a full commit SHA.
- Do not weaken an existing required check to make a branch green.

## Finish

```yaml
agent: ci
job: add or update CI
status: complete
artifacts: []
findings: []
decisions_owed: []
next: orchestrator
```
