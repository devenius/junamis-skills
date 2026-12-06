---
name: payments
version: "1.0.0"
idempotent: false
description: Use when a project needs payment integration or a billing flow change. Covers idempotency, webhooks, test mode, and failure handling. Never runs a live charge or changes a production price.
---

# payments

Use when a project needs payment integration or a billing flow change. Covers idempotency, webhooks, test mode, and failure handling. Never runs a live charge or changes a production price.

## Steps

1. Detect the payment provider and the existing flow.
2. Use provider test mode for every local step.
3. Make the charge and the webhook idempotent.
4. Handle declined, retried, refunded, and disputed paths.
5. Stop before any live key, charge, or price change.

## Rules

- Never use a live key or run a charge.
- Never log a card value or a full payment payload.
- Every webhook is verified before it is trusted.
- A price or plan change is a user decision.

## Finish

```yaml
agent: payments
job: payments task
status: complete
artifacts: []
findings: []
decisions_owed: []
next: user
```
