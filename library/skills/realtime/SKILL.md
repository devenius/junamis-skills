---
name: realtime
version: "1.0.0"
idempotent: false
description: Use when a NestJS or Node service needs WebSockets, server-sent events, or live updates. Covers connection lifecycle, authorization, fan-out, and backpressure.
---

# realtime

Use when a NestJS or Node service needs WebSockets, server-sent events, or live updates. Covers connection lifecycle, authorization, fan-out, and backpressure.

## Steps

1. Detect the existing transport and gateway pattern.
2. Authorize the connection before subscribing.
3. Handle reconnect, heartbeat, and cleanup.
4. Bound the fan-out and the message size.
5. Test the disconnected and unauthorized paths.

## Rules

- Never broadcast to a channel the client may not read.
- Do not hold an unbounded per-connection buffer.
- Do not add a new transport without approval.
- Keep production traffic out of tests.

## Finish

```yaml
agent: realtime
job: realtime task
status: complete
artifacts: []
findings: []
decisions_owed: []
next: orchestrator
```
