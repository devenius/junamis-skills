# L2 rubrics

One YAML file per task (`EQ-T01.yaml` … `EQ-T12.yaml`), plus `generic.yaml` and an optional calibration set under `calibration/`.

## Rules

- Every criterion has five anchors (0–4), a discriminator sentence and a stated evidence requirement.
- The generic criteria R1–R6 come from `generic.yaml`; task criteria are specific to the task's acceptance criteria.
- `checks` lists the exact check IDs from the B2a/B2b acceptance contract with their severity (`MP`, `NC`, `CD`). The harness reads this list; IDs are never renamed by the implementation.
- A rubric is frozen before any experimental answer is generated. `index.yaml` records the SHA-256 of every rubric file. A change to a rubric that has been used in a run creates a new `rubric_version` and invalidates comparisons with the old one. Pre-experiment revisions on an unmerged branch may keep version 1; the index hash is the current identity.
- A rubric never names the experimental condition. Judges see the task, the applicable-skill list (identical in both conditions), the rubric and the anonymous answer.
- Calibration scores are provisional unless two domain experts have adjudicated them. The file says which.

## Accepted pre-experiment exceptions

These are recorded rather than silently ignored. They must be revisited before the first experimental run.

- Level-4 anchors that add test or documentation strength rather than a new behavior: `EQ-T01` C3, `EQ-T05` C5, `EQ-T06` C3/C4, `EQ-T11` C1/C2/C4/C6. The test-strength criteria (R2, C5/C6 where applicable) score that evidence; level 4 here does not add a second behavior.
- Criterion overlaps where one check legitimately asserts both: `EQ-T01` C1/C2 (idempotency scoping), `EQ-T02` C1/C2 (concurrency invariants), `EQ-T06` C2/C5 (container constraints), `EQ-T09` C1/C2 (admin exposure). The more specific criterion owns the requirement; the other may only claim the part its check actually asserts.
- No exception applies to a critical-defect cap: `cap_sources` in `generic.yaml` is authoritative.

## Scoring

Each half is normalized from the 0–4 scale to 12 points: the generic half is `mean(R1..R6) / 4 × 12`; the task half is `mean(task criteria) / 4 × 12`. Caps come from `generic.yaml` only (`cap_sources`, `harness_status_mapping`). The lowest applicable cap wins, and totals are reported to one decimal.
