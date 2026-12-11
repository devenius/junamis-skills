# L2 rubrics

One YAML file per task (`EQ-T01.yaml` … `EQ-T12.yaml`), plus `generic.yaml` and an optional calibration set under `calibration/`.

## Rules

- Every criterion has five anchors (0–4), a discriminator sentence and a stated evidence requirement.
- The generic criteria R1–R6 come from `generic.yaml`; task criteria are specific to the task's acceptance criteria.
- `checks` lists the exact check IDs from the B2a/B2b acceptance contract with their severity (`MP`, `NC`, `CD`). The harness reads this list; IDs are never renamed by the implementation.
- A rubric is frozen before any experimental answer is generated. `index.yaml` records the SHA-256 of every rubric file. A change creates a new `rubric_version` and invalidates comparisons with the old one.
- A rubric never names the experimental condition. Judges see the task, the applicable-skill list (identical in both conditions), the rubric and the anonymous answer.
- Calibration scores are provisional unless two domain experts have adjudicated them. The file says which.

## Scoring

Each half is normalized from the 0–4 scale to 12 points: the generic half is `mean(R1..R6) / 4 × 12`; the task half is `mean(task criteria) / 4 × 12`. Caps come from `generic.yaml` only (`cap_sources`, `harness_status_mapping`). The lowest applicable cap wins, and totals are reported to one decimal.
