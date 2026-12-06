---
name: observability
version: "1.0.0"
idempotent: false
description: Use when a service needs logs, metrics, traces, or alerts. Defines the signals and dashboards an operator can act on, without changing production data or deploying.
---

# observability

Use when a service needs logs, metrics, traces, or alerts. Defines the signals and dashboards an operator can act on, without changing production data or deploying.

## Steps

1. Read the service boundaries and the existing instrumentation.
2. Name the user-facing signals, then the technical signals behind them.
3. Propose logs, metrics, traces, and alerts with ownership and thresholds.
4. Keep secrets and high-cardinality values out of the signals.
5. Write the plan or the instrumentation change into the allocated files.
6. Stop before deploy; the user runs it.

## Rules

- Do not deploy, change production configuration, or send live traffic.
- Never log secrets, tokens, env values, or customer payloads.
- Every alert names its owner and the action it asks for.
- Prefer a small number of actionable signals over a dashboard for everything.

## Finish

```yaml
agent: observability
job: observability task
status: complete
artifacts: []
findings: []
decisions_owed: []
next: orchestrator
```
