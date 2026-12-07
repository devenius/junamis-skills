---
name: software-engineering-refactoring
description: "Restructure, rename, extract, move, or clean up code while proving observable behavior does not change. Use when the user says behavior must stay the same and the work is shape rather than function. Locks current behavior with characterization tests first, changes code in small reversible steps, and preserves public compatibility or provides a deprecation path."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-engineering
  category: foundation
  kind: capability
---

# Software engineering: refactoring

## Purpose and activation

Change the shape of code without changing what it does, and prove the preservation with tests written before the change. The deliverable is a smaller diff than a rewrite, a green suite before and after, and evidence that public behavior is unchanged.

Activate when:

- The request is to rename, extract, inline, move, split, merge, or reorganize code and behavior must not change.
- A seam is needed before a feature: introduce an interface, adapter, or module boundary with no behavior change.
- A file or component has grown hard to change and the user wants structural cleanup only.
- A large rewrite is proposed and a staged, behavior-preserving path would reduce risk.

Do not activate when the request changes behavior, even slightly. A "cleanup" that fixes a bug, changes a message, alters ordering, or changes a default is a behavior change wearing refactoring clothes.

## When not to use

- New or changed behavior belongs to `software-engineering-implementation` (planned).
- Unknown-cause failures belong to `software-engineering-debugging` (planned); fix them separately, before or after the refactor, never inside it.
- Dependency version changes belong to `software-engineering-dependency-management`.
- A design decision about boundaries or modules belongs to `software-architecture`; refactoring executes a decision, it does not choose one.
- A performance rewrite that changes output, timing guarantees, or resource use is an optimization task; measure it with `performance` instead.
- Repository-wide history rewrites, file moves that break external consumers without a deprecation path, and framework migrations need a staged plan, not a single refactor pass.

## Project discovery

Before editing:

1. **Test baseline**: the exact test command, whether it is green, coverage of the target area, and the runtime of the focused suite.
2. **Other checks**: type-check, lint, build, and any contract, snapshot, or golden-file checks.
3. **Public surface**: exported symbols, HTTP routes, CLI flags and exit codes, config keys, serialized formats, event names, database columns.
4. **Consumers**: importers inside the repository, published package consumers, sibling services, scripts, templates, and dynamic references such as string-based imports or reflection.
5. **Working tree**: confirm it is clean, or record exactly what is uncommitted so a later failure can be attributed.
6. **Conventions**: module layout, naming, file organization, and any project rule about deprecation.
7. **Rollback**: the last known-good commit and how to return to it.

If the target area has no meaningful tests, writing characterization tests is the first deliverable, not an optional extra.

## Workflow

1. **Frame the refactor.** Write one sentence: "change `<shape>` in `<scope>`; behavior unchanged." List the files. If it spans more than roughly ten files or more than one public boundary, split it and confirm the first slice.
2. **Map observable behavior.** For each entry point, list inputs, outputs, side effects, error paths, ordering, timing assumptions, and quirks. Include serialization details: field presence versus null, date and number formats, key order where it is observable.
3. **Characterize.** Write tests that assert the current behavior, including behavior that looks wrong. Run them on the unmodified tree. They must pass. If one fails, the behavior is not understood yet: stop and investigate.
4. **Prove the tests bite.** When cheap, break one behavior on purpose, confirm a test fails, then revert. A test that cannot fail proves nothing.
5. **Plan the seams.** Order the transformations so each step compiles and keeps the suite green: rename, extract function, extract module, move, inline, introduce interface, add adapter, branch by abstraction.
6. **Execute one step at a time.** One transformation per step. Run the focused tests and the type check or linter after each. Run the broader suite at checkpoints.
7. **Stop on red.** Revert that step. Do not edit the characterization test to match the new code. Report which step broke and the failing evidence.
8. **Preserve compatibility.** Search the whole repository for every renamed or moved symbol before renaming. For published or cross-service surfaces, keep a deprecated re-export, alias, or adapter for a stated period and document the removal.
9. **Confirm.** Run the full suite, compare the public surface with the baseline, and record the result. For hot paths, compare a before/after measurement on the same workload.

### Step order that usually works

- Rename private symbols before moving them across modules.
- Extract before you inline elsewhere; do not do both in one step.
- Introduce the seam and route one caller through it before routing all callers.
- Move code in a separate step from changing its signature.
- Delete the old path only after every caller and test uses the new one.

### Large or risky refactors

- **Strangler**: keep the old path, add the new path behind a switch, migrate callers gradually, then remove the old path.
- **Branch by abstraction**: put an interface in front of the changing part, implement it twice, switch the wiring, then delete the loser.
- **Parallel change**: add the new shape, support both shapes at the boundary for one release, migrate producers and consumers, then remove the old shape.
- **Expand-contract** for schemas: add, backfill, dual-write or dual-read, switch, remove. Never rename a column and hope.

## Correctness, security and operations

- **Correctness**: preserved behavior is the whole contract. Tests, type checks, and a surface diff are the evidence. Treat any changed test expectation as a behavior change.
- **Security**: moving a trust boundary, validation step, or authorization check is a behavior change unless proven otherwise. Keep validation at the same boundary, and re-run the security-relevant tests. Do not relocate secret handling.
- **Performance**: a shape change can alter complexity, allocation, query counts, or startup cost. Measure before and after when the code is on a hot path or has a stated budget.
- **Compatibility**: semver and public API promises are part of behavior. Renames of exported symbols, routes, config keys, or serialized fields are breaking changes and need a deprecation path.
- **Maintainability**: the point of the change is a clearer structure, so leave the code easier to read than it was: remove the temporary shims you introduced, keep names accurate, and avoid inventing a new pattern for one call site.
- **Operations**: prefer reversible commits and staged rollout. If the refactor changes deployment shape, feature flags or parallel running may be needed; document rollback before rollout.
- **Version-dependent advice**: language and framework idioms for extraction and deprecation differ by major version. Confirm the discovered version before recommending a mechanism.

## Failure modes and recovery

| Failure | Why it hurts | Recovery |
|---|---|---|
| Editing characterization tests to pass | Hides the behavior change the test existed to catch | Revert the test edit; confirm with the user whether behavior was meant to change |
| Mixing a bug fix into the refactor | Makes the diff unauditable and couples risk | Extract the fix as a finding, revert it, handle it separately |
| Renaming without searching consumers | Breaks importers outside the edited folder | Search the repository and package surface first; add a shim if already released |
| One giant step | A failure cannot be attributed or reverted cleanly | Split into single transformations and redo from the last green point |
| Dirty baseline | A failure cannot be attributed to the change | Stash or record the baseline; rerun on a clean tree |
| Flaky suite treated as green | Hides real regressions | Rerun to separate flake from failure, report it, do not skip |
| Serialization drift | Consumers break on format, nullability, or key presence | Assert exact output in characterization tests |
| Removing "dead" code that is referenced dynamically | Runtime failure that static search missed | Search strings, config, templates, and reflection before deleting |
| Breaking public API without deprecation | Downstream breakage at upgrade time | Keep an alias or adapter for the stated period |
| Refactor never ends | Scope grows while risk stays high | Time-box by seam; land what is green and report the rest as planned work |

If the refactor cannot proceed without a behavior decision, report `blocked` or `needs-decision` with the exact choice, rather than deciding silently.

## Verification and completion criteria

Evidence required:

- Characterization tests pass on the unmodified tree **and** after the final step.
- The full suite result matches the baseline: no new failures, no skipped tests added.
- Type check, lint, and build pass, or their absence is stated.
- The public surface diff is empty, or every change has an approved deprecation path.
- Performance measurement is unchanged or within the stated budget, when in scope.
- The final diff contains only refactoring plus the tests and deprecation shims it required.

Complete when a reviewer can rerun the suite and the surface check and see behavior preserved. Never report "behavior unchanged" without the tests that demonstrate it.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `software-engineering` — parent workflow, risk classes, and approval rules. Load it when the refactor needs coordination with other work.
- `testing` (planned) — when the target has no usable tests and a characterization strategy must be chosen.
- `testing-regression` (planned) — when the risk is regression across a broad surface rather than one component.
- `git` (planned) — before moving files, renaming across history, or preparing a reversible sequence of commits.
- `software-architecture` — when the refactor is really a boundary or module decision.
- `database-migrations` — when the "refactor" includes schema shape; use expand-contract.
- `technical-documentation` — when public API, configuration, or migration notes must be updated.

## External recommendations

None. Behavior-preserving refactoring depends on the project's own tests, build, and compatibility policy, and no reviewed external skill adds reliable value beyond the guidance here.

## Sources

- `library/skills/refactor-safely/SKILL.md` version 1.0.0 — scope limits, characterization-first sequence, stop-on-red rule, rename and test-tampering warnings. Read 2026-12-07.
- Michael Feathers, *Working Effectively with Legacy Code* (2004) — characterization tests, seams, and safe change in untested code.
- Martin Fowler, *Refactoring: Improving the Design of Existing Code*, 2nd edition (2018) — behavior-preserving transformations, small steps, and the catalog of mechanics.
- Martin Fowler, "StranglerFigApplication" (2004) — incremental replacement of an old path by a new one.
- `docs/composition.md` — refactoring's place relative to testing, architecture, and migrations. Read 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| `references/characterization-tests.md` | The target lacks tests, output is large or serialized, or you need to prove the tests can fail |
| `references/seams-and-rollout.md` | Planning a sequence of extractions, a strangler or branch-by-abstraction change, compatibility shims, or a rollback path |
