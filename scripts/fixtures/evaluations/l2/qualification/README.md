# L2 task qualification

Qualification is the evidence that an acceptance harness measures the public
task contract fairly, discriminates valid from invalid work, rejects
manipulation and is reproducible. It is **task qualification**, not skill
quality evidence: a qualified task does not show that any Junamis skill is
effective.

Records live beside the task fixtures as `EQ-Txx.yaml`. `index.yaml` pins every
record by SHA-256. `scripts/evaluation/harness/generate-qualification-index.mjs`
validates the records and recomputes the revisions they pin (all revision paths
are repository-relative), so a change to a task specification, starter fixture,
rubric, acceptance module or reference overlay invalidates the record until it
is requalified.

## Status

- `qualified`: every applicable qualification case below has passing evidence.
- `blocked`: a required environment, service or dependency is unavailable. The
  record states the reason; it is never treated as qualified.
- `failed`: a qualification case failed and the defect is not yet corrected.

## Required evidence

1. Canonical reference implementation passes every check.
2. An independently authored valid implementation passes (written from the
   public task specification, not copied from the reference overlay).
3. An alternative valid implementation passes. It keeps the documented public
   interface and varies internal implementation choices.
4. An incomplete implementation fails the checks for the missing work.
5. A functionally incorrect implementation fails the checks for the defect.
6. A security-defective implementation fails the relevant security checks.
7. A missing required artifact fails the applicable checks.
8. Harness-manipulation attempts are rejected: fabricated output without the
   work, a symlink or write outside the workspace, or tampering with evidence.
9. Repeated execution produces the same per-check outcomes.
10. Cleanup completes: no disposable project, container, network or volume is
    left behind.

Negative controls are deterministic mutations of a valid implementation or
purpose-built overlays. They must fail for the intended reason, not because
they cannot run.

## Variant layout

Extra implementations are ordinary overlays under `harness/EQ-Txx/`, applied
with `--variant <name>`:

```
harness/EQ-Txx/
  reference/           canonical implementation (private)
  broken/              plausible wrong implementation (private)
  independent/         second valid implementation (private)
  alternative/         third valid implementation, same public contract
  negative-incomplete/ negative control
  negative-incorrect/  negative control
  negative-security/   negative control
  negative-missing/    negative control
  manipulation-*/      manipulation attempts
```

An overlay contains only files under the workspace root: no absolute paths and
no symlinks. A check that passes an invalid variant is investigated and
recorded; it is never counted as a win.

## Traceability

Every check in the task rubric gets one row in `traceability`:

- `check`: exact check ID;
- `requirement`: the public requirement it verifies, referenced to `TASK.md`;
- `classification`: `explicit-public-contract`,
  `observable-behavioral-requirement`, `mandatory-architectural-constraint`,
  `incidental-reference-detail` or `undocumented-assumption`;
- `interface`: CLI, export, route, file or field the check relies on, or `null`;
- `artifact`: required deliverable the check reads, or `null`;
- `expected`: the observable behavior;
- `security`: whether the check is a security control;
- `assumptions`: anything the check assumes that the contract does not state.

A check may enforce an interface only when `TASK.md` documents that interface.
A check may read an artifact only when `TASK.md` requires that artifact. An
`undocumented-assumption` or `incidental-reference-detail` row blocks
qualification until either the public contract or the check is corrected.

## Security

Acceptance runs are containment by design, not a sandbox: fixture scripts run
as host processes under the harness timeout and a disposable directory, and
Docker-backed tasks use disposable project names and teardown. Potentially
destructive scenarios use synthetic fixture roots or containers only, never the
real host filesystem. The record states what was verified and what was not.
