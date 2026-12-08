# Measurable design goals

Load this when success criteria are vague or when a design must be accepted against evidence.

## Why measure

"Make it intuitive" cannot be evaluated, prioritized or defended. A measurable goal turns a wish into a test: a metric, a baseline, a target and a method.

## Goal anatomy

| Field | Meaning | Example |
|---|---|---|
| Goal | The user or business outcome | Complete checkout without help |
| Metric | How it is observed | Task success rate; median time |
| Baseline | Current value | 61% success, 4m10s |
| Target | Desired value | 80% success, under 3m |
| Method | How to measure | Moderated test, 8 participants; funnel analytics |
| Owner | Who is accountable | Product manager |

If the baseline is unknown, the first task is to capture it, not to invent it.

## Good metrics

- **Tied to user value**, not vanity: task success, error rate, time on task, support contacts, retention after a key action.
- **Sensitive to the design change** and not dominated by unrelated factors.
- **Observable** with the tools the team actually has.
- **Bounded** so a target is meaningful.

Pair an outcome metric with a guardrail (for example, conversion up but complaints not up).

## HEART-style coverage

- **Happiness:** satisfaction, perceived ease.
- **Engagement:** depth or frequency of meaningful use.
- **Adoption:** new users who start.
- **Retention:** users who return.
- **Task success:** efficiency, effectiveness, error rate.

Use the subset that matches the job; do not force all five.

## Qualitative signals

Not everything is a number. Use structured observation, severity-rated findings and verbatim quotes alongside metrics. A single severe failure can outweigh a good average.

## Setting targets honestly

- Base targets on the baseline, comparable products or a minimum bar, and say which.
- Prefer "reduce errors by X" over an arbitrary round number with no basis.
- State the confidence: a small-sample qualitative target is directional, not statistical.

## Acceptance criteria

Write criteria a reviewer can check:

- "A first-time user completes the primary task without assistance in 8 of 10 sessions."
- "No critical accessibility failure in the primary flow."
- "Empty, error and offline states are all reachable and explained."

## Anti-patterns

| Anti-pattern | Problem | Fix |
|---|---|---|
| Metric with no baseline | Cannot show improvement | Capture baseline first |
| Proxy mistaken for outcome | Clicks rise while success falls | Pair with an outcome |
| Moving target | Goal changes to fit results | Freeze criteria before testing |
| One source of truth missing | Conflicting numbers | Define the canonical source |

## Reporting

Present results as: metric, baseline, observed, target, met or not, evidence, and limitations. Do not round a failure into a success.
