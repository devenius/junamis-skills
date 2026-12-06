---
plan_id: PLAN-2026-001
title: Central Agent Communication Center (CACC)
status: complete
owner: plan
created: 2026-12-06
updated: 2026-12-06
scope:
  - src/comm/**
  - src/types/comm.ts
  - test/comm-*.test.js
  - test/helpers/comm.js
  - scripts/comm.mjs
  - docs/specs/cacc.md
  - docs/runbooks/comm.md
  - docs/design/other/cacc.md
  - library/agents/orchestrator.md
  - package.json
---

# CACC implementation plan

## Summary

Implement the Central Agent Communication Center as a local-first coordination service: a `junamis-comm` CLI backed by one transactional store, with targeted durable messaging, fenced notification delivery, per-instance presence leases, owner/handoff protocols, decisions, and claims. The work reuses the state-engine primitives (`atomicWriteFile`, path containment, lease semantics, the strict YAML subset) instead of building a parallel orchestration stack.

The contract is `docs/specs/cacc.md`.

## Goal

A working `junamis-comm` CLI and service, with tests proving that transport never invokes a model, offline recipients never lose messages, and no CACC record can bypass the branch/PR policy.

## Non-goals

- No model invocation, prompt storage, or reasoning trace.
- No second task model: `assignment_id` is the state-engine `task_id`.
- No owner UI, chat, or separate notification system.
- No merge or main-branch authority, and no claim of strong isolation outside the sandbox.
- No RECONCILE detector changes in this phase.

## Context

| # | Fact | Evidence | Implication |
|---|---|---|---|
| F1 | Node >= 26, ESM, TypeScript, no runtime dependencies | `package.json` | `node:sqlite` is a built-in; no ORM or YAML dependency added |
| F2 | One bin per subsystem | `package.json` | `junamis-comm` follows the pattern |
| F3 | `.junamis/` and `.orchestrator/` are gitignored | `.gitignore` 8-9 | Runtime data lives there, never committed |
| F4 | Atomic writes, `0600`/`0700`, path containment | `src/orchestrator/fsx.ts` | Reused for markers, journals, credentials |
| F5 | Session lease with TTL and stale takeover | `src/orchestrator/lease.ts` | Separate execution lease, same semantics |
| F6 | Journal-first commit pairing | `src/orchestrator/store.ts` | Same recovery philosophy |
| F7 | Strict dependency-free YAML subset | `src/design/yaml.ts` | Reused for owner/handoff; flow sequences of scalars added |
| F8 | `RESUME.md` I1-I8 and boot B1-B8 | `library/RESUME.md` | Integration points: preflight, resume report |
| F9 | `HANDOFF.md` step block | `library/HANDOFF.md` | `agent finish` report is separate |
| F10 | Design surfaces carry checksums | `docs/design/_schema.md` | New CACC surface added |
| F11 | RECONCILE is deterministic | `docs/runbooks/RECONCILE.md` | Unchanged |
| F12 | `R-BRANCH`, `R-PR`, `R-APPROVAL` are normative | `library/ORCHESTRATOR.md` | No CACC feature touches `main` |
| F13 | `SAFETY.md` gates destructive and remote commands | `library/SAFETY.md` | Unchanged |
| F14 | T1-T7 prove crash/replay/lease safety | `test/orchestrator-*.test.js` | CACC mirrors the style |
| F15 | `pnpm test` = build + typecheck + tests | `package.json` | CACC tests join the same gate |

## Decisions

1. **CLI:** `junamis-comm`, matching the one-bin-per-subsystem convention.
2. **Storage:** `node:sqlite` (available in the runtime), WAL, one writer transaction per mutation. No runtime dependency.
3. **Runtime root:** `<main-checkout>/.junamis/comm`, resolved from the shared Git directory; `JUN_COMM_ROOT` overrides.
4. **Handoff location:** `<comm-root>/handoff.md`, leaving `.junamis/handoff.md` (session state) untouched.
5. **Owner YAML:** reuse the strict parser; add flow sequences of scalars only.
6. **Targeting:** a delivery binds to one execution; one active execution per logical agent is the default.
7. **Identity:** token from `JUN_COMM_TOKEN` or `JUN_COMM_INSTANCE`; no `--from`, no client-side ids or timestamps.

## Phases

| phase | goal | scope | verification | commit |
|---|---|---|---|---|
| 0 | Foundations: root resolution, project id, shared YAML | `src/comm/paths.ts`, `src/design/yaml.ts` | root and parser tests | `feat(comm): foundations` |
| 1 | Store, ids, identity, audit | `src/comm/store.ts`, `ids.ts`, `identity.ts` | migration and auth tests | `feat(comm): store and identity` |
| 2 | Groups, presence, executions | `src/comm/groups.ts`, `presence.ts` | lifecycle tests | `feat(comm): groups and presence` |
| 3 | Messages, deliveries, markers, journals | `src/comm/messages.ts`, `delivery.ts`, `view.ts` | fencing and crash tests | `feat(comm): targeted delivery` |
| 4 | Owner and handoff protocols | `src/comm/owner.ts`, `handoff.ts` | YAML and atomicity tests | `feat(comm): owner protocol` |
| 5 | Decisions and claims | `src/comm/decisions.ts`, `claims.ts` | revision and conflict tests | `feat(comm): decisions and claims` |
| 6 | CLI, packaging, docs | `src/comm/cli.ts`, `scripts/comm.mjs`, `package.json`, `docs/**` | CLI contract tests, full gate | `feat(comm): integration` |
| 7 | Simulation and verification | `test/comm-e2e.test.js`, `CHANGELOG.md` | full gate | `test(comm): end-to-end` |

## Fact simulation (before implementation)

| Scenario | Trace | Expected facts | Test |
|---|---|---|---|
| S1 Targeted working agent | send -> membership -> working -> lease -> epoch -> marker | 1 message, frontend + orchestrator deliveries, frontend marker only | T1 |
| S2 Offline recipient | send -> deferred -> no marker | durable row, no marker, no model | T2 |
| S3 Orchestrator offline | send -> orchestrator deferred | durable copy, no marker | T3b |
| S4 Send vs offline race | send commits -> epoch changes -> publisher re-checks | marker skipped, delivery preserved | T5b |
| S5 Crash after commit | outbox pending -> reopen -> reconcile | no loss, no duplicate line | T6 |
| S6 Partial journal | trailing half line -> reconcile | truncated to last newline | T6 |
| S7 Owner id reuse | edit OWN-002 content | conflict surfaced, nothing rerun | owner test |
| S8 Two instances | same role, two processes | separate leases and inboxes | T8b |
| S9 Membership removal | remove member | access revoked, deliveries cancelled, markers removed | core tests |
| S10 Closed group | send after close | rejected `conflict` | core tests |
| S11 Resume backlog | resume offline agent | bounded backlog, no marker burst | E2E |
| S12 Main push via message | message asks for main push | no effect; policy unchanged | by construction |

## Risks

| Risk | Mitigation |
|---|---|
| Scope explosion | Vertical slices, each shippable and tested |
| SQLite availability | Verified in the runtime before use; the store is the only SQLite module |
| Notification race | Fencing epoch plus an eligibility re-check in one transaction |
| Owner content loss | Write-if-missing, never rewrite, hash dedupe, last valid snapshot |
| Handoff collision | Separate `<comm-root>/handoff.md` |
| Partial journal | Tail reconciliation and truncation to the last newline |
| Token burn | No model calls in transport; a test scans the compiled transport for model clients |
| Weakened permissions | No restriction changes; security gate unchanged |
| Two sources of truth | Explicit bridge: state engine owns task status, CACC owns presence/delivery |

## Verification

```bash
pnpm build
pnpm typecheck
pnpm test
pnpm lint
pnpm run check:config
pnpm run check:skills-lock
pnpm run check:pack
pnpm run check:security
pnpm run check:sandbox
pnpm run check:yaml
node --test test/comm-*.test.js
```

## Open questions

1. Should `junamis-comm` also be reachable as `junamis-orchestrator comm`?
2. Which platforms are covered by CI for the SQLite path?
3. Should claims become enforced by the sandbox write layer later?
