---
surface_id: other/cacc
kind: other
status: active
version: 1.0.0
owner: library/document
code_paths:
  - src/comm/**
  - src/types/comm.ts
  - scripts/comm.mjs
depends_on: []
related_tasks: []
last_reviewed: 2026-12-06
design_checksum: sha256:778e8aa0ea74e56f8dfad9ba650be95cdcdf1bfdcfb6e09242ad61915a768e53
---

## Intent

A durable, targeted coordination channel for agents working on one project. It separates three concepts: a message is a record, a `.new` file is a delivery signal, and a model invocation is an explicit orchestrator action. The channel exists so agents can coordinate shared contracts without a chatroom that wakes every agent.

## Current state

`src/comm/` implements the service: path resolution from the shared Git directory, a SQLite store (`node:sqlite`) with `PRAGMA user_version` migrations, token identity, groups, assignments and execution leases, targeted messages, fenced marker publication, journal projections, revisioned decisions, advisory claims, `owner.md`, and `handoff.md`.

The CLI is `junamis-comm` (`scripts/comm.mjs` -> `dist/comm/cli.js`). Groups are managed with `group create|list|info|add|remove|close|archive`. Messages use `send`, `direct`, `reply`, `read`, `inbox`, `ack`, `watch`, and `wait`. Decisions use `propose`, `approve`, `object`, `escalate`, and `decision ...`. Claims use `claim`, `renew`, `release`, and `claims list`. Presence uses `agent register|dispatch|resume|heartbeat|finish|suspend|stop`, `orchestrator start`, and `status`. Owner-facing operations are `owner init|paths|check` and `handoff publish|history`. Maintenance is `init` and `reconcile`.

Every operation returns one JSON envelope with `--json` and a stable exit code: 0 ok, 1 usage, 2 unauthorized, 3 conflict, 4 invalid transition, 5 invalid input, 6 not found, 7 stale lease. Human mode prints a few lines. Runtime data lives at `<main-checkout>/.junamis/comm/` (`JUN_COMM_ROOT` overrides), and nothing there is committed.

Identity is a token from `JUN_COMM_TOKEN` or `JUN_COMM_INSTANCE`; there is no `--from`, and client ids, sequences, and timestamps are never trusted. Delivery binds to one execution through a fencing epoch, so an offline transition can never publish a stale marker.

## Known gaps

- Provider-native real-time notification hooks are not simulated; messages appear at the next explicit CLI or bootstrap checkpoint.
- Claims are advisory until the sandbox write layer enforces them.
- Non-sandbox isolation under one OS identity is documented, not enforced.
- Platform CI coverage for the SQLite path is unverified beyond Linux.
- `watch --follow` is a polling loop; it is a convenience, not an event bus.

## Change log

- 2026-12-06 · v1.0.0 · Promoted to active for the 1.2.0 release · library/document
- 2026-12-06 · v0.1.0 · Created the CACC service, CLI, tests, and contracts · PLAN-2026-001 · library/document
