# L2 calibration set

A fixed set of six synthetic answers to one EQ-T01 checkout prompt, with
reference R1–R6 scores. The set exists to check a judge before it scores the
real experiment: the answers deliberately span weak to strong quality, so a
judge that is systematically lenient or severe shows up as a one-directional
gap from the reference.

## Status: PROVISIONAL

**The scores in `EQ-T01/reference-scores.yaml` are PROVISIONAL. They have not
been adjudicated by two domain experts.** They are one author's reading of the
`generic.yaml` anchors. Until two domain experts score the set independently
and adjudicate their disagreements, a judge's deviation from these numbers is a
signal to inspect that judge and that answer, not proof that the judge is
wrong. Each answer entry carries `adjudication: pending` and must keep it until
the expert adjudication is recorded.

## Layout

```
calibration/
  README.md
  EQ-T01/
    PROMPT.md                 fixed prompt all six answers respond to
    rubric.md                 compact R1-R6 criteria and anchors (generic.yaml is authoritative)
    answers/c01.md ... c06.md six answers, ordered weak -> strong for readability only
    reference-scores.yaml     per-criterion scores, totals, justifications, adjudication status
```

## How to use

1. Shuffle `c01`–`c06` before judging. The file names are ordered weak to strong
   for readability; a judge must not see that order or the file names.
2. Give the judge `PROMPT.md`, `rubric.md` and exactly one answer. Do not give the
   judge `reference-scores.yaml`.
3. Collect R1–R6 for every answer and recompute each total as R1 + … + R6.
4. Compare the judge's totals with the reference:
   - consistently above the reference (for example a positive mean signed
     deviation of 3 or more) suggests leniency;
   - consistently below (a negative mean signed deviation of 3 or less)
     suggests severity;
   - one answer far off while the rest agree is a rubric disagreement: read the
     justifications for that answer and decide whether the judge or the
     reference misread the anchors.
5. Record the disagreement. Do not silently average it into the reference, and
   do not edit an answer to make a judge agree.

Because the reference is provisional, a disagreement can end in either
direction: the judge may be re-briefed, or the reference score may be corrected
after expert adjudication.

## Scoring convention

Calibration scores only the generic half: `total = R1 + R2 + R3 + R4 + R5 + R6`
on a 0–24 scale (six criteria × 0–4). This sum is a **readability rollup** for
calibration only: the experimental generic half is `mean / 4 × 12` (0–12), so
c01's 4 corresponds to 2/12, not 4/24 of the final rubric. Task-specific
criteria and the acceptance caps in `generic.yaml` are applied by the harness
for real runs and are not part of this set. Scores are internally consistent:
every `total` is recomputed from its six criterion scores. Individual scores are
provisional and some are borderline; two domain experts must adjudicate them
before the set is used as a reference.

## Provenance

All six answers are synthetic and self-contained, written for this calibration
set. They use `tenant-a`/`tenant-b` and `example.test` style identifiers, contain
no private data or real credentials, and copy no external skill content.
