# Plans

The OpenCode built-in `plan` agent authors plans under `.opencode/plans/` (project-local,
gitignored). It is not given any format or content rules by this project.

This folder is the committed archive. A plan lands here only when it is adopted:

```bash
junamis-orchestrator plan inbox
junamis-orchestrator plan inspect --file <name>.md
junamis-orchestrator plan adopt --file <name>.md
```

Adoption marks the authored file's sha256 in `.junamis/plans.index.json` and copies the
plan here. Every plan file in this folder uses the same layout: `_template.md`.

A plan is a sequence of phases with an explicit scope, verification, and commit per phase.

```bash
docs/plans/<slug>.md
```

The `plan` agent may edit only `.opencode/plans/**`. It may read, glob, grep, and run
read-only shell commands. It never edits code, tests, configs, or other docs, and it
never writes here directly.

See [`docs/runbooks/plans.md`](../runbooks/plans.md) for the full lifecycle and the trust
rules.
