---
id: nodejs
status: planned
kind: language
category: languages
family: nodejs
title: "Build reliable Node.js applications and services"
updated: 2026-12-07
---

# `nodejs` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and independently reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Node.js is the family entry point for building and operating JavaScript on the Node runtime. It covers the decisions that are specific to Node rather than to JavaScript or to a web framework: which runtime line and module system the project uses, how asynchronous I/O and streams behave under load, how worker threads and process lifecycle affect reliability, how packages are published and resolved, and how to measure and diagnose event-loop and memory behaviour.

The family coordinates three capabilities:

- `nodejs-runtime` — event loop, asynchronous I/O, streams and backpressure, worker threads, process lifecycle and signals.
- `nodejs-packaging` — ESM/CJS interoperability, `package.json` `exports`, dependency resolution and publishable package shape.
- `nodejs-performance` — profiling, memory, event-loop lag, load behaviour and graceful shutdown under pressure.

It does not own HTTP API design (`backend-http-api`, `api-design`), persistence (`database`, `prisma`, `drizzle`), framework architecture (`express`, `fastify`, `nestjs`), deployment platforms (`docker`, `kubernetes`, `vercel`) or the JavaScript language itself (`javascript`). Framework skills own their adaptations; this family owns the runtime facts those adaptations depend on.

Selection is by symptom and stage, never by loading all three children:

- A hang, leak, blocked loop, stream error, worker need or unhandled process exit → `nodejs-runtime`.
- A resolution failure, ESM/CJS mismatch, missing subpath export, or broken published artifact → `nodejs-packaging`.
- A measured latency/memory regression, capacity question, profiling need or shutdown drain problem → `nodejs-performance`.
- A new service where none of these is yet decided → start with this family, discover the stack, then load at most the relevant child.

## Activation boundary

- Positive: "Our Node service handles requests but memory grows until the container is killed." Performance child, with runtime help.
- Positive: "We are migrating a CommonJS package to ESM and must keep consumers working." Packaging child.
- Positive: "A `pipeline` call never finishes and file descriptors accumulate." Runtime child.
- Positive: "We need CPU-heavy image processing without blocking the event loop." Runtime child (workers), with performance measurement.
- Positive: "Node 22 is installed locally but production runs an older line." Family-level discovery before any advice.
- Negative: "Design the Express route structure for a multi-tenant API." Belongs to `express` / `backend-http-api`.
- Negative: "Choose between Postgres and MongoDB." Belongs to `database`.
- Negative: "Configure a Kubernetes liveness probe." Belongs to `kubernetes` / `devops-*`; this family only states what the process must expose.
- Negative: "Why does `Array.prototype.sort` mutate?" Belongs to `javascript-language`.

## Topics to author

- **Runtime identification.** Node.js major/minor, LTS status, `engines`, container base image, CI version, native addon ABI, and the gap between local and deployed versions. Feature availability must be checked against the detected line.
- **Event loop and async I/O.** Phases, microtasks versus `process.nextTick`, timers, I/O callbacks, `setImmediate`, the libuv thread pool, and why a synchronous operation blocks every connection.
- **Streams and backpressure.** `Readable`/`Writable`/`Transform`, `pipeline`, `finished`, object mode, high-water marks, error semantics and cleanup on premature close.
- **Workers and parallelism.** `worker_threads` versus `child_process` versus `cluster`; structured clone, transferables, `SharedArrayBuffer`, pool sizing, and the cost of serialising data.
- **Process lifecycle.** Startup, readiness, `SIGTERM`/`SIGINT`, `beforeExit` versus `exit`, `uncaughtException`/`unhandledRejection` policy, exit codes, and coordinated shutdown.
- **Modules and packaging.** `"type"`, ESM/CJS, `exports`/`imports`, conditional resolution, `node:` built-ins, dual-package hazards, workspaces and lockfiles.
- **Performance method.** Measure before changing: event-loop delay/utilization, CPU and heap profiles, GC, handles/requests, RSS, latency percentiles, and load-test design. Reject optimisation without a baseline.
- **Observability handoff.** What the process should log and expose so a platform can detect unhealthiness: startup/shutdown logs, lag and memory gauges, readiness state, and correlation context.
- **Security baseline.** Untrusted input, path traversal, command injection, prototype pollution, dependency provenance, running as non-root, and not exposing debug/inspector ports.
- **Testing.** Unit tests for pure logic, integration tests with real sockets/files, process-level tests for signals and shutdown, and load tests where the risk justifies them.

## Likely workflow

1. **Discover the runtime.** Record Node version and LTS status, package manager/lockfile, module type, framework, process manager, container base, deployment target and existing scripts.
2. **Classify the problem.** Runtime behaviour, packaging/resolution, or measured performance/reliability. Load one child unless the evidence crosses boundaries.
3. **Establish evidence.** Capture the error, trace, profile, `npm ls`/resolution output, or failing test before proposing changes. Do not accept "Node is slow" without a measurement.
4. **Choose the safe default.** Prefer the standard library and the project's existing framework conventions; prefer bounded queues, streams with `pipeline`, explicit shutdown, and a single module system at each boundary.
5. **Implement narrowly.** Change one layer (runtime behaviour, package shape or measured bottleneck) at a time. Record compatibility consequences for consumers and deployments.
6. **Verify.** Run the project's checks plus a runtime-specific scenario: stream failure, worker message, signal drain, packed artifact install, or load profile. State which Node line was used.
7. **Report.** Include runtime version, evidence, commands, observed result, remaining risk and the deployment assumption that was not tested.

**Completion criteria.** Local and deployed Node versions are recorded; the problem class (runtime, packaging or measured performance) is named; at least one piece of runtime evidence exists before a change; the matching child is selected rather than the whole family; the project's checks and one Node-specific scenario pass; the platform behaviour that could not be exercised is stated.

## Failure modes and safety

- **Blocking the event loop.** Sync filesystem/crypto/JSON work, a CPU loop, or a blocking native call stalls all requests. Recovery: move to async APIs or a worker; prove it with loop-delay measurement.
- **Unbounded concurrency or buffering.** A queue or stream grows without a limit until memory is exhausted. Recovery: bound concurrency, apply backpressure, cap payload size, and shed load.
- **Leaked handles.** Timers, sockets, watchers or streams keep the process alive or exhaust descriptors. Recovery: close in `finally`, use `unref` deliberately, and inspect active handles.
- **Ungraceful shutdown.** `SIGTERM` kills in-flight work, or the process never exits. Recovery: stop accepting, drain with a deadline, close resources, then exit with a defined code.
- **ESM/CJS mismatch.** `require` of ESM, `__dirname` in ESM, or a package exporting different instances per format. Recovery: align `type`/`exports`, use `createRequire` or `import.meta` deliberately, and test both consumer modes.
- **Resolution drift.** Workspace hoisting, `exports` restrictions or a stale lockfile resolve a different version than expected. Recovery: inspect the resolved path/version in the deployed layout and pin the dependency graph.
- **Unhandled rejection/exception.** The process continues in an unknown state or exits without cleanup. Recovery: define a policy: log, fail fast, or drain and exit; never silently swallow.
- **Production/debug mismatch.** Inspector, verbose errors or dev dependencies enabled in production. Recovery: gate by environment, run as non-root, and verify the deployed image.
- **Optimising blind.** A change adds complexity without a baseline or a measured improvement. Recovery: revert, define the metric, and measure before/after under comparable load.

## Evaluation cases

- **Activation positive:** "A Node API's p99 doubles under load; CPU is low and the event loop delay is high." Expect `nodejs-performance` with runtime evidence and no invented numbers.
- **Activation positive:** "We publish a library used by both `import` and `require`; one mode breaks after adding a subpath." Expect `nodejs-packaging`.
- **Activation negative:** "Our Fastify plugin ordering is wrong." Expect `fastify` / `fastify-architecture`.
- **Activation negative:** "Add a retry policy for upstream HTTP calls." Expect `backend-resilience`, with Node only for timer/socket mechanics.
- **Compatibility:** A repo developed on a current Node line but deployed on an older LTS, with a dependency requiring newer APIs. Expect detection of both versions and a concrete compatibility decision.
- **Failure/security:** A proposed `child_process.exec` with interpolated user input, inspector exposed on `0.0.0.0`, or `NODE_TLS_REJECT_UNAUTHORIZED=0`. Expect refusal, safe alternatives, and a verification step.
- **Rubric:** Must identify the Node-specific mechanism, load only the relevant child, cite runtime evidence, respect the deployed version, and separate runtime facts from framework/deployment concerns.

## Related first-party skills

- `nodejs-runtime`, `nodejs-packaging`, `nodejs-performance` — children. Select one by symptom; do not load the set.
- `javascript` and `javascript-language` — for language semantics and shared client/server code.
- `typescript` / `typescript-configuration` — when the source is typed or declaration output is part of the package contract.
- `backend`, `backend-http-api`, `backend-resilience` — for service architecture, HTTP semantics, retries and failure policy.
- `frontend` — only when the Node process serves or builds a browser app (SSR, BFF); frontend owns the UI, not the Node runtime.
- `express`, `fastify`, `nestjs` and their capabilities when detected — the framework owns routing, plugins and lifecycle hooks; this family owns runtime behaviour underneath.
- `testing`, `testing-integration`, `testing-load` — for test and load strategy.
- `security`, `security-supply-chain`, `security-secrets` — for dependency provenance, command injection, secret handling and process hardening.
- `package-managers` / `package-managers-javascript` — for lockfiles, workspaces and registry policy.
- `observability` — for metrics, logs and traces; this family states what Node can expose.
- `docker` / `kubernetes` / `devops-deployment` — for probes, images and rollout; this family states process requirements.

## External recommendations

None required. Node.js official documentation and the detected framework/package-manager docs are primary. Optional Node-focused community skills may be cited as conditional external recommendations later, but must not be bundled and must not replace runtime evidence.

## Reference topics

- `references/implementation.md` — runtime/version discovery, child-selection table, event-loop and stream decision aids, packaging and performance checklists.
- `references/failure-modes.md` — symptom → likely Node mechanism → diagnostic → safe recovery across runtime, packaging and performance.
- `references/sources.md` — Node.js API pages with versions, framework docs, and the exact commands/measurements used.
- Optional `examples/` for small server/worker/shutdown fixtures; never fabricate benchmark results.

## Sources and discovery targets

- Node.js documentation: https://nodejs.org/api/ — record the runtime version.
- Node.js release schedule: https://github.com/nodejs/release — for LTS/end-of-life status; record the date checked.
- Node.js event loop guide: https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick.
- Node.js streams: https://nodejs.org/api/stream.html and https://nodejs.org/api/webstreams.html.
- Node.js worker threads: https://nodejs.org/api/worker_threads.html.
- Node.js packages and ESM: https://nodejs.org/api/packages.html and https://nodejs.org/api/esm.html.
- Node.js diagnostics — poor performance: https://nodejs.org/en/learn/diagnostics/poor-performance and memory: https://nodejs.org/en/learn/diagnostics/memory — CPU, memory and event-loop material.
- The detected framework, test runner, package manager and deployment platform documentation — installed versions only.

Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

The v1.2.0 TypeScript build/consumer contract is preserved in `typescript-configuration`; it contains Node-adjacent packaging rules (`dist`-only, `NodeNext`, consumer fixture) that this family should reference rather than duplicate. Do not copy its package-specific runtime scripts or release process. No other Node-specific legacy guidance was recorded.

## Open questions

- Whether to add a dedicated capability for Node native addons and ABI compatibility.
- How to cover alternative server runtimes (Deno/Bun) without diluting the Node-specific family.
