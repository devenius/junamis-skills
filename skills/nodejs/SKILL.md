---
name: nodejs
description: "Use when a Node.js task is broad or its runtime line, module system or symptom is not yet identified: choosing a supported release, reviewing a service's runtime behaviour, streams, workers, package resolution or measured performance, or reconciling local and deployed Node versions. Entry point to nodejs-runtime, nodejs-packaging and nodejs-performance; selects the smallest relevant child."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nodejs
  category: languages
  kind: language
---

# Node.js

## Purpose and activation

Produce a Node.js-specific decision or change that names the runtime line, selects the narrowest capability and rests on runtime evidence. This family is the entry point when the problem is recognisably Node.js but the mechanism is not yet classified, or when local, CI and production versions may disagree.

Activate for:

- A service, CLI, worker or build tool runs on Node.js and the task crosses runtime, package or performance concerns.
- "Node 22 is installed locally but production runs an older line" or a dependency now requires a newer API.
- A hang, leak, blocked loop, stream error, worker need or unhandled exit is reported without a clear cause.
- A published package resolves or imports differently for `import` and `require`.
- A latency, memory or shutdown problem needs a Node-specific mechanism rather than a framework answer.
- A new Node.js service must choose its module system, process model and operational contract.

The family does not replace the programmer's own evidence: every recommendation must be checked against the detected version and the project's actual scripts.

## When not to use

- Language semantics (closures, promises, iterators, prototypes): use `javascript` / `javascript-language`.
- Route, plugin, guard or dependency-injection structure: use the detected framework (`nestjs` is ready; `express` and `fastify` are planned).
- HTTP status, error envelope, idempotency or API versioning: use `backend` / `backend-http-api`.
- Schema, transaction or query-plan work: use `database` and its capabilities.
- Container probes, rollout or platform configuration: use `devops-deployment`; this family only states what the process must expose.
- A live outage: stabilise or roll back first with `reliability-incident-response`, then analyse Node.js behaviour.
- A browser bundle, rendering or hydration problem: use the frontend or framework skill.

## Project discovery

Record these before advising. Do not infer a version from a blog post or from the machine you happen to be using.

| Area | Evidence to collect |
|---|---|
| Declared runtime | `engines.node`, `.nvmrc`, `.node-version`, `.tool-versions`, `volta` or `mise` configuration. |
| Resolved runtime | Lockfile, CI setup action or matrix entry, container base image tag and digest. |
| Installed runtime | `node --version`, `process.versions`, `process.release.lts`, `process.versions.modules` (native-addon ABI). |
| Production runtime | Image or buildpack runtime, process manager, platform runtime setting and termination grace period. |
| Module system | `package.json` `type`, file extensions, `exports`/`imports`, transpiler or bundler output, whether source and build output differ. |
| Framework and process model | Framework version, server entrypoint, worker/queue processes, cluster use, signal handlers. |
| Package manager | Name and version, lockfile, workspaces, registry policy, install command used by CI. |
| Native dependencies | Packages with prebuilt binaries or `node-gyp`, required ABI, build toolchain in the image. |
| Acceptance | The exact command, endpoint, profile or process behaviour that proves the change works, on a named Node line. |

Useful read-only checks:

```bash
node --version
node -p "JSON.stringify({node:process.version,lts:process.release.lts,uv:process.versions.uv,modules:process.versions.modules,v8:process.versions.v8})"
node -p "require('./package.json').engines"
node -p "require('./package.json').type ?? 'commonjs'"
npm ls --depth=0
pnpm list --depth 0
```

If the production image can be inspected, run `node --version` inside it rather than assuming it matches the Dockerfile tag.

## Workflow

1. **State the decision.** One sentence: fix a runtime failure, restore package resolution, prove a measured regression, or choose a service baseline. Name the acceptance test.
2. **Pin the runtime line.** Compare declared, installed, CI and production versions. Determine whether the line is Current, Active LTS, Maintenance LTS or end-of-life from the official release schedule. A version gap is a finding, not an invitation to upgrade silently.
3. **Collect evidence before changing code.** Capture the error and stack, the failing command, a loop-delay or profile sample, the resolution output, or the packed-artifact install result. "Node is slow" or "ESM is broken" is not evidence.
4. **Classify the problem.** Runtime behaviour, package shape/resolution, or measured performance/reliability. Load one child; add a second only when the evidence crosses the boundary.
5. **Choose the safe default.** Standard library before a new dependency; the project's existing framework conventions; one module system at each boundary; bounded queues and buffers; explicit shutdown; measurement before optimisation.
6. **Implement one layer.** Change runtime behaviour, package shape or a measured bottleneck separately. Record consumer and deployment compatibility consequences.
7. **Verify on the target line.** Run the project's checks plus one Node-specific scenario: stream failure, worker crash, signal drain, packed-artifact install or load profile. State the exact version used.
8. **Report.** Include the version evidence, mechanism, commands run, observed result, remaining risk and any platform behaviour not exercised.

### Child selection

| Symptom or task | Load | Why |
|---|---|---|
| Hang, blocked loop, stream error or backpressure, worker need, signal shutdown, handle leak | `nodejs-runtime` | Owns event loop, async I/O, streams, workers, lifecycle and signals. |
| `ERR_MODULE_NOT_FOUND`, ESM/CJS mismatch, missing subpath, broken `exports`, publishable package shape | `nodejs-packaging` | Owns module resolution, conditional exports and package contracts. Delivered in the same batch. |
| A measured latency, throughput, memory, event-loop-lag or capacity problem; profiling request | `nodejs-performance` | Owns measurement, profiles, memory analysis and load evidence. Delivered in the same batch. |
| New service with no decision made yet; local/production version conflict | Stay in this family | Discover first, then select at most one child. |

Do not load all three. A stream bug does not require packaging guidance; an `exports` error does not require a profiler.

### Decision points

- **Standard library or dependency?** Prefer the built-in when it meets the requirement; adding a package adds supply-chain, resolution and upgrade cost.
- **One module system or dual output?** Prefer one format per boundary. Dual output is a compatibility commitment that must be tested in both consumer modes.
- **Single process or workers/cluster?** Add processes only for measured CPU isolation, crash isolation or platform requirements; container replicas usually replace `cluster`.
- **Fix now or measure first?** If the complaint is quantitative, measure first. If users are failing, stabilise and roll back before optimising.
- **Upgrade Node or change code?** Choose by support status, native-addon ABI, deployment control and the size of the compatibility surface. Never assume the newest line is deployable.

## Correctness, security, performance and operations

**Correctness**

- Feature availability is version-dependent. Verify an API against the detected line's documentation and, where practical, a one-line runtime check before relying on it.
- Keep one module format at each boundary unless a tested dual-package contract exists. `require` of ESM, `import.meta` under CommonJS, and duplicate module instances are correctness bugs, not style issues.
- Treat the event loop as a shared resource. Synchronous filesystem, crypto, compression or large JSON work blocks every connection and timer.
- Bound concurrency, queue depth, payload size and stream buffers. An unbounded queue converts a latency problem into an out-of-memory kill.
- Close what you open: streams, sockets, watchers, workers, timers and database clients. Verify with the project's process-level test.

**Security**

- Never interpolate untrusted input into a shell command. Use `execFile`/`spawn` with an argument array, or avoid the child process entirely.
- Do not expose the inspector (`--inspect`) on a public interface, enable `NODE_TLS_REJECT_UNAUTHORIZED=0`, or ship development error pages to production.
- Run as a non-root user, keep secrets out of `process.env` dumps and logs, and treat package provenance and lockfile integrity as part of the runtime contract.
- Validate untrusted paths before filesystem access; resolve and confine them to an allowed root. Avoid unsafe deserialisation of messages from untrusted peers.

**Performance**

- Establish a baseline: latency percentiles, throughput at a stated error rate, event-loop delay, CPU, heap/RSS, handles and descriptors. State the environment and run count.
- Distinguish a correctness signal (loop blocked, backpressure ignored) from a tuning question. Fix the mechanism first; profile only when the cause is unknown.
- Account for startup cost: worker threads, new processes and large dependency graphs are not free. Prefer reuse over per-request creation.
- Do not publish a benchmark number, throughput claim or memory limit that was not measured on the project's runtime line.

**Operations**

- Define startup, readiness, drain and exit. `SIGTERM` must stop accepting work, finish or fail in-flight work within a deadline, close resources and exit with a defined code.
- Log the runtime version at startup and expose health, event-loop lag, memory and active handles where the platform can read them.
- Record the platform's termination grace period. A drain deadline longer than that period causes a hard kill and defeats the shutdown code.
- Keep deploy and rollback commands reproducible and name the Node line they assume.

**Maintainability**

- Keep one source of truth for the supported Node range: `engines`, CI matrix and the production image must agree. Update them in one change.
- Keep process entrypoints thin: configuration, wiring, signal handlers and startup only. Business logic belongs in testable modules.
- Do not wrap a standard-library primitive in a project abstraction unless it adds a tested guarantee. Wrappers drift from the runtime's error and cancellation semantics.
- Record version-dependent decisions next to the code or in the project's operational notes, with the Node line and the reason.

## Failure modes and recovery

- **Version mismatch.** Local tests pass on a newer line than production. Reproduce on the declared/production version, or record the incompatibility and block the change.
- **Blocking the event loop.** Synchronous I/O, CPU loops or native calls stall all work. Move to async APIs, streaming or a worker; prove the stall with loop-delay measurement.
- **Unbounded concurrency or buffering.** Memory grows until the process is killed. Add limits, apply backpressure, shed load and alert on queue depth.
- **Leaked handles.** Timers, sockets, watchers or workers keep the process alive. Close in `finally`, clear timers, terminate workers and inspect active resources.
- **Ungraceful shutdown.** In-flight work is dropped or the process never exits. Make shutdown idempotent with a deadline and a forced-exit path.
- **ESM/CJS mismatch.** One consumer mode breaks after a packaging change. Test both modes from a packed artifact, not from the source tree.
- **Resolution drift.** Workspace hoisting or a stale lockfile resolves a different version than expected. Inspect the path and version actually loaded in the deployed layout.
- **Swallowed rejection/exception.** The process continues in an unknown state. Define a policy: log, stop accepting, drain briefly and exit non-zero; never silently ignore.
- **Debug configuration in production.** Inspector, verbose errors or development dependencies increase exposure. Gate by environment and verify the deployed artifact.
- **Blind optimisation.** Complexity increases without a baseline. Revert, define the metric and compare under the same load and environment.

When blocked, say which version, command or platform check could not be run, what evidence is missing and which decision remains conditional. Do not present an unverified mechanism as confirmed.

## Verification and completion criteria

Use the project's own commands first; add only the Node-specific check the task needs.

```bash
node --version
node --check path/to/entry.js
node --test
node --trace-warnings path/to/entry.js
node -p "JSON.stringify(process.versions)"
```

- For packaging: pack the artifact, install it into a temporary consumer and test both `import` and `require` entrypoints.
- For runtime: run a process-level test that injects a stream error, kills a worker or sends `SIGTERM`, then asserts resource cleanup and exit code.
- For performance: record baseline and result with the same command, data, concurrency and machine; report percentiles and run count.
- For deployment: run the version check inside the built image and state the platform behaviour that was not exercised.

Complete when:

- declared, installed, CI and production Node versions are recorded with evidence;
- the problem class is named and the matching child (or none) is justified;
- at least one piece of runtime evidence exists before the change;
- the project's checks and one Node-specific scenario pass on a named line;
- security and operational constraints are stated, and every untested platform assumption is listed.

Never claim a check ran unless it did, and never report a benchmark result without its method.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

Family children — select one by symptom, never load the set:

- `nodejs-runtime` — event loop, async I/O, streams and backpressure, workers, process lifecycle and signals. Available with this batch.
- `nodejs-packaging` — ESM/CJS interoperability, `exports`/`imports`, resolution and publishable package shape. Delivered in the same batch; if it is unavailable in your checkout, use the family fallback.
- `nodejs-performance` — profiling, memory, event-loop lag, load behaviour and shutdown under pressure. Delivered in the same batch; if it is unavailable in your checkout, use the family fallback.

Cross-domain, only when the task needs them:

- `javascript` and `javascript-language`: promise, closure, iterator and module-semantics questions.
- `typescript` / `typescript-configuration`: typed source, declaration output and `NodeNext` packaging rules.
- `backend`, `backend-http-api`, `backend-resilience`: service architecture, HTTP semantics and retry policy above the runtime.
- `nestjs`: framework routing, DI, guards and lifecycle hooks; `express` and `fastify` (planned): the same concerns for those frameworks.
- `testing` (planned), `testing-integration` (planned), `testing-load` (planned): test and load strategy beyond the Node-specific reproduction.
- `security` and `security-supply-chain` (planned), `security-secrets` (planned): dependency provenance, command injection and secret handling.
- `observability` (planned): metrics, logs and traces after this family defines what Node can expose.
- `devops-deployment`, `docker` (planned), `kubernetes` (planned): images, probes, grace periods and rollout.

## External recommendations

None. Node.js official documentation and the detected framework, package-manager and platform documentation are authoritative. A project may have approved Node.js guidance of its own; treat it as conditional advice and keep this family's version and evidence checks as the fallback.

## Sources

- Node.js, *Releases* (checked 2026-12-07; Node 26.14.0 was the latest LTS; 26, 24 and 22 were LTS lines, 20 and 25 were EOL): https://nodejs.org/en/about/previous-releases
- Node.js v26.14.0 API documentation (checked 2026-12-07): https://nodejs.org/api/
- Node.js, *The Node.js event loop, timers, and `process.nextTick()`* (checked 2026-12-07; timer ordering changed with libuv 1.45.0 / Node.js 20): https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick
- Node.js, *Stream* and *Web Streams* API (v26.14.0; `stream/promises` `pipeline`/`finished`): https://nodejs.org/api/stream.html and https://nodejs.org/api/webstreams.html
- Node.js, *Worker threads* (v26.14.0; stable since v12.11): https://nodejs.org/api/worker_threads.html
- Node.js, *Process* (v26.14.0; signals, `beforeExit`, `uncaughtException`, `getActiveResourcesInfo`): https://nodejs.org/api/process.html
- Node.js, *Modules: Packages* and *Modules: ECMAScript modules* (v26.14.0; `type`, `exports`, dual-package hazard): https://nodejs.org/api/packages.html and https://nodejs.org/api/esm.html
- Node.js, *Diagnostics: poor performance* and *memory* (checked 2026-12-07): https://nodejs.org/en/learn/diagnostics/poor-performance and https://nodejs.org/en/learn/diagnostics/memory
- Node.js, *Security best practices* (checked 2026-12-07): https://nodejs.org/en/learn/getting-started/security-best-practices

Version-dependent note: support windows, flags and APIs change. Re-check the release schedule and the target line's API page before making a support or compatibility claim.

## Reference map

- [Child selection and version discovery](references/runtime-selection.md) — load when the task is broad, when several concerns overlap or when local, CI and production versions disagree.
- [Node.js runtime and packaging contract](references/nodejs-contract.md) — load for the shared rules a change must preserve: async I/O, module systems, process lifecycle, security baseline and operational handoff.
- [Sources and verification log](references/sources.md) — load when citing Node.js behavior, checking a version-gated API or recording what was actually verified.
