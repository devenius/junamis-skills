# LLM as judge

## When to load this reference

Load when you use a model to score another model's output, or when you are asked
to trust, audit or replace an existing judge.

## What a judge is good for

- Scalable, cheap-ish scoring of open-ended text where exact match fails.
- Pairwise preference between two outputs.
- Checking rubric items ("does the answer cite a source?", "is it grounded?").
- Triaging a large candidate set before human review.

It is not an oracle. For high-stakes gates, a judge is one signal among several.

## Known biases and failure modes

| Bias | Symptom | Mitigation |
|---|---|---|
| Position bias | Prefers the first (or second) answer | Randomize order; evaluate both orders and average |
| Verbosity bias | Prefers longer answers | Control length; score rubric items independently |
| Self-preference | A model favors its own outputs | Use a different judge model, or validate and report |
| Sycophancy | Agrees with a confident but wrong answer | Blind the judge to the expected label; hide authorship |
| Rubric ambiguity | Judge interprets criteria differently per item | Anchor with labeled examples; make criteria binary where possible |
| Score clustering | Almost everything gets 4/5 | Use pairwise or a forced choice; ask for reasons |
| Non-determinism | Same input, different score | Fix temperature to 0 where supported, repeat, report spread |
| Prompt injection via candidate | The answer under test manipulates the judge | Delimit the candidate as data; never concatenate it into instructions |
| Length/format leakage | Judge reacts to formatting not content | Normalize formatting before scoring |

## Calibrating a judge

1. Label a sample of 50-200 items with humans under the same rubric.
2. Run the judge on that sample.
3. Measure agreement: exact agreement, Cohen's kappa or Krippendorff's alpha for
   categorical scores, or rank correlation for pairwise.
4. Inspect disagreements; refine the rubric or the judge prompt, not the labels.
5. Report the agreement number next to any judge-derived result.
6. Re-validate when the judge model, prompt or rubric changes.

An unvalidated judge is an opinion generator.

## Judge prompt design

- State the task and the rubric explicitly, one criterion per line.
- Provide a few anchored examples showing each score.
- Delimit the candidate with clear tags and instruct the judge to treat it as data.
- Ask for a structured verdict (score plus a short rationale) and parse it strictly.
- Avoid asking for confidence numbers unless you use them; models are poorly
  calibrated on them.
- Keep the judge prompt versioned like any other prompt.

## Cost, privacy and operations

- Pin the judge model and version; a silent judge upgrade changes results.
- Cache judgments by input hash to avoid paying twice.
- Batch and rate-limit; a judge over thousands of cases is a real bill.
- Send only what is needed; evaluation data may contain PII, and third-party
  judging is a data-processing decision.
- Store raw candidate, judge verdict and rationale for audit.

## When not to use a judge

- Deterministic checks can decide it (schema validity, exact match, unit tests, compiler, tool success).
- The decision is high-stakes and irreversible (payments, safety enforcement) without human review.
- The judge cannot see enough context to judge (missing retrieved documents).
- The cost of a wrong verdict exceeds the cost of human labeling.

## Verification

- Report judge-vs-human agreement on a labeled sample.
- Show a disagreement review, not just the aggregate.
- Run the same item in both orders and check stability.
- Assert the judge cannot be steered by injected text in the candidate.
