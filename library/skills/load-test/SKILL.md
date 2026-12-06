---
name: load-test
version: "1.0.0"
idempotent: true
description: Use when performance needs a load test rather than a page-size measurement. Designs a read-only load profile, measures it against user budgets, and reports the numbers and method.
---

# load-test

Use when performance needs a load test rather than a page-size measurement. Designs a read-only load profile, measures it against user budgets, and reports the numbers and method.

## Steps

1. Read the budgets and the system under test.
2. Design a load profile that matches real traffic and a safe target.
3. Run only against an environment the user approved.
4. Report throughput, latency percentiles, error rate, and saturation.
5. Stop at the first sign of damage to a shared environment.

## Rules

- Read-only against production; never send write traffic.
- Do not start a load test without the user naming the target.
- Report the method and the exact commands.
- If no budget exists, ask for one.

## Finish

```yaml
agent: load-test
job: load-test task
status: complete
artifacts: []
findings: []
decisions_owed: []
next: user
```
