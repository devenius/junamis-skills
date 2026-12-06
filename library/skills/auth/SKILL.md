---
name: auth
version: "1.0.0"
idempotent: false
description: Use when a service needs authentication or authorization implemented. Covers sessions, tokens, guards, role checks, and safe defaults. Never touches production identity data.
---

# auth

Use when a service needs authentication or authorization implemented. Covers sessions, tokens, guards, role checks, and safe defaults. Never touches production identity data.

## Steps

1. Detect the existing identity provider and auth library.
2. Map every protected route to its required role or permission.
3. Implement deny-by-default checks on the server.
4. Handle session expiry, rotation, and logout.
5. Add tests for the denied and the allowed path.

## Rules

- Never store a plaintext password or a long-lived secret in the repo.
- Never trust a client-side role check.
- Do not change production identity data.
- Do not weaken an existing guard to make a test pass.

## Finish

```yaml
agent: auth
job: auth task
status: complete
artifacts: []
findings: []
decisions_owed: []
next: orchestrator
```
