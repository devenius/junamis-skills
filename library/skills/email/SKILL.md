---
name: email
version: "1.0.0"
idempotent: false
description: Use when a project needs transactional email. Covers templates, providers, retries, and deliverability basics without sending production mail.
---

# email

Use when a project needs transactional email. Covers templates, providers, retries, and deliverability basics without sending production mail.

## Steps

1. Detect the existing mail provider and template system.
2. Implement the template and the send path behind a test transport.
3. Handle retries, bounces, and idempotency.
4. Keep unsubscribe and consent rules where the product requires them.
5. Do not send to a real recipient without approval.

## Rules

- Never send a production email in a test.
- Never put a credential in a template or the repo.
- Do not scrape or import an address list.
- Every retry is bounded and observable.

## Finish

```yaml
agent: email
job: email task
status: complete
artifacts: []
findings: []
decisions_owed: []
next: orchestrator
```
