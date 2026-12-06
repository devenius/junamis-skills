# Plans

The OpenCode built-in `plan` agent is the only writer here. It is read-only
everywhere else.

Every plan uses the same layout: `_template.md`. A plan is a sequence of phases
with an explicit scope, verification, and commit per phase.

```bash
docs/plans/<slug>.md
```

The `plan` agent may edit only `docs/plans/**`. It may read, glob, grep, and run
only read-only shell commands. It never edits code, tests, configs, or other
docs.
