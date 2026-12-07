# Child selection and version discovery

## When to load this reference

Load when the request is broad, when two concerns overlap (for example a packaging change that also affects startup), or when local, CI and production Node.js versions disagree. Do not load it for a single, already-classified stream or `exports` bug.

## What must be proven first

A Node.js recommendation is only as good as its version evidence. Establish four views separately:

| View | Typical evidence | Question it answers |
|---|---|---|
| Declared | `engines.node`, `.nvmrc`, `.node-version`, `.tool-versions`, Volta/mise config | What does the project say it supports? |
| Resolved | Lockfile, CI matrix, setup action version | What will a reproducible build actually use? |
| Installed | `node --version`, `process.versions` | Can this machine run the task now? |
| Deployed | Image tag/digest, buildpack, platform runtime setting | What runs in production? |

Do not merge them. A declared `>=20`, an `.nvmrc` of `22`, CI on `24` and an image on `20` are four different claims. Report all four and say which one governs the change.

### Commands

```bash
node --version
node -p "JSON.stringify({node:process.version,lts:process.release.lts,modules:process.versions.modules,uv:process.versions.uv,v8:process.versions.v8})"
node -p "require('./package.json').engines"
node -p "require('./package.json').type ?? 'commonjs'"
npm ls --depth=0
pnpm why <package>
docker run --rm <image> node --version
```

The last command only works when the image is available locally or pullable under the project's policy. If it cannot run, record the deployed version as unverified rather than assuming it.

### Support status

Use the official release schedule, not memory. At 2026-12-07 the page listed Node 26 (Lithium), 24 (Krypton) and 22 (Jod) as LTS lines, Node 20 and 25 as end-of-life, and Node 27 as an alpha. Production should use an Active or Maintenance LTS line unless the project has an explicit, owned reason.

Check:

- Is the line still supported for security fixes?
- Does the deployment platform or base image support it?
- Do native dependencies publish prebuilds for its ABI (`process.versions.modules`)?
- Does the framework version support it?
- Is the line available in the team's update path, or is it only on a developer laptop?

Never silently upgrade the runtime to make a library work. An upgrade changes ABI, built-ins, defaults and the support contract.

## Classification

Ask one question: what evidence exists?

| Evidence | Class | Destination |
|---|---|---|
| A prompt or hang with no CPU/latency measurement; stream, signal, worker or timer mechanism named | Runtime behaviour | `nodejs-runtime` |
| A resolution error, `ERR_REQUIRE_ESM`, missing subpath, wrong loaded version, broken packed artifact | Package/module contract | `nodejs-packaging` |
| A number: p99, throughput, RSS, heap, GC, loop delay, capacity | Measured performance/reliability | `nodejs-performance` |
| No evidence, several concerns, or an unknown stack | Discovery | This family |

If the evidence supports two classes, pick the one that blocks the acceptance test and record the second as a follow-up. Do not load both by default.

### Symptom routing

| Symptom | Likely mechanism | Load |
|---|---|---|
| All requests stall during one operation | Sync I/O, CPU loop, native call, libuv pool exhaustion | `nodejs-runtime` |
| Memory rises with traffic, no leak in heap snapshot | Ignored backpressure, unbounded queue, large buffers | `nodejs-runtime` |
| Process stays alive after tests | Timer, server, watcher or worker handle | `nodejs-runtime` |
| `SIGTERM` loses requests | Missing drain, early `process.exit()`, grace period too short | `nodejs-runtime` |
| `Cannot find module` after adding a subpath | `exports` map or condition mismatch | `nodejs-packaging` |
| Two copies of a module or `instanceof` fails | Dual-package hazard, resolution drift | `nodejs-packaging` |
| p99 rises while CPU is low | Event-loop delay, pool saturation, downstream wait | `nodejs-performance` with runtime context |
| RSS grows over days | Heap/retainer or native memory | `nodejs-performance` |
| CPU at 100% under load | Hot code or insufficient parallelism | `nodejs-performance` first |

## Compatibility decisions

### Choose the contract

1. **Support the oldest deployed line** unless the project explicitly drops it. Test on that line in CI.
2. **Use `engines` for intent, CI for enforcement, and deployment for truth.** Add a CI matrix entry for the minimum and the production line when they differ.
3. **Gate optional features at runtime** with a capability check (`typeof fn === 'function'`) only for enhancements that have a fallback. Do not use feature detection to paper over an unsupported minimum.
4. **Do not depend on an experimental flag** in production unless the project owns the flag, tests it and records the removal plan.

### API version traps

Verify against the target line's API page before relying on:

- `import.meta.dirname` / `import.meta.filename` (added later than `import.meta.url`; check the line);
- `import.meta.main` (newer and still marked early development at the date checked);
- `process.getActiveResourcesInfo()` (v17.3.0/v16.14.0, stable only in v24.0.0/v22.16.0);
- `server.closeIdleConnections()` / `closeAllConnections()` (v18.2.0);
- `stream/promises` `pipeline` and `finished` (v15.0.0);
- `AsyncLocalStorage` stable status (v16.4.0);
- structured-clone and transferable support in workers;
- error codes and default behaviours that changed between majors.

The list is a prompt to check, not a compatibility table. Read the `History` block on the exact page.

### Upgrade or adapt

| Condition | Prefer |
|---|---|
| Target line lacks a non-critical convenience API | Adapt the code or add the dependency |
| Target line is EOL or unsupported by the platform | Plan an upgrade with ABI, CI, image and framework checks |
| A dependency requires a newer major | Check whether an older supported version exists before forcing a runtime upgrade |
| Native addon has no prebuild for the target ABI | Use a prebuild-supported line or accept a build toolchain and test it |
| Only a developer machine is newer | Fix the development contract; do not change production to match a laptop |

An upgrade plan must include: versions before/after, supported status, native addon ABI, lockfile refresh, CI matrix, container base digest, framework compatibility, a rollback path and a smoke test inside the built artifact.

## Fallback when a child is unavailable

If the selected child is not present in the installed set:

- apply this family's discovery, safety and verification rules;
- use the [runtime and packaging contract](nodejs-contract.md) for shared constraints;
- state which detailed procedure is missing and keep the recommendation conditional;
- do not invent `exports` semantics, benchmark methods or profiling results.

The family remains usable without any child. A family answer must still name the version evidence, the mechanism and a verification command.

## Sources

- Node.js, *Releases* (checked 2026-12-07; LTS and EOL status): https://nodejs.org/en/about/previous-releases
- Node.js, *Modules: Packages* and *Modules: ECMAScript modules* (v26.14.0; `type`, `exports`, `imports`, dual-package hazard): https://nodejs.org/api/packages.html and https://nodejs.org/api/esm.html
- Node.js, *Worker threads* and *Process* (v26.14.0; `process.getActiveResourcesInfo` history and ABI fields): https://nodejs.org/api/worker_threads.html and https://nodejs.org/api/process.html
