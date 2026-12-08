---
name: fastify
description: "Build and review Fastify APIs: discover the installed major, plugin graph, schema strategy, logger and runtime, then apply the smallest change with a route-level test. Use for broad Fastify work such as a new service baseline, a production-readiness review, or a request that spans encapsulation, contracts and operations. Routes narrow problems to the architecture, contracts or operations child. Does not own generic API design, databases or deployment platforms."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: fastify
  category: backend
  kind: framework
---

# Fastify

Fastify is not Express with a different name. `register` creates a new encapsulation scope, decorators are visible only to descendants, hooks are scoped except for `onClose`, and a route schema both validates input and drives serialization. Advice that assumes a flat middleware chain will produce bugs that look mysterious: a decorator missing in a sibling, a hook running for health checks but not API routes, a response field silently stripped.

## Purpose and activation

Activate when the task is:

- a broad request: "review this Fastify API", "add a feature to our Fastify service", "is this production-ready";
- a new Fastify service that needs a baseline for plugins, schemas, error handling, logging and tests;
- an existing repository whose Fastify major, plugin versions or schema strategy must be discovered before routing;
- a change that crosses more than one of structure, contract and runtime, where the primary child is not obvious;
- a migration or upgrade question that starts with "which Fastify version are we on?".

Outcome: an inventory of the installed stack, a primary child selected with reasons, a scoped change, and `inject`-based evidence. A broad request is not permission to rewrite the plugin graph.

## When not to use

- The framework is Express, NestJS, Hono or another Node.js HTTP toolkit: use the matching framework skill or `nodejs`.
- The task is narrowly about decorator visibility, hooks or plugin structure: use `fastify-architecture`.
- The task is narrowly about JSON Schema, Ajv options, serialization or OpenAPI: use `fastify-contracts`.
- The task is narrowly about Pino redaction, metrics, shutdown, security plugins or benchmarks: use `fastify-operations`.
- The task is generic HTTP semantics, resource naming, pagination or error envelopes: use `backend-http-api` or `api-design`.
- The task is choosing a database, auth provider, broker or hosting platform: use `database`, `authentication`, `message-queues` (planned) or `devops`.
- The runtime is blocked, leaking handles or mishandling signals below Fastify: use `nodejs-runtime`.
- Users are failing in production right now: stabilise and roll back with `reliability-incident-response`.

## Project discovery

Read the repository before recommending anything:

| Area | Evidence |
|---|---|
| Fastify major | `package.json`, lockfile and the resolved `fastify` version. 5.12.8 is stable at authoring; 6.0.0 was at alpha.6, and v6 changes content-type and validation behavior. |
| Node.js | `node --version` and `engines`. Node 26.14.0 was the authoring environment, not a requirement. |
| Language | TypeScript or JavaScript, module system, build/transpile step and type provider. |
| Plugins | Every `register` call, `@fastify/*` versions, `fastify-plugin` usage, prefixes and load order. |
| Schema strategy | JSON Schema at the route, shared `$ref` schemas, TypeBox/Zod/type provider, Ajv options, response schemas and OpenAPI generation. |
| Hooks | Which hooks are registered, at which scope, and whether route-level hooks are used. |
| Logging | Logger enabled, level, serializers, redaction, request IDs and destination. |
| Runtime | `listen` options, body and connection limits, `trustProxy`, timeouts, health routes and signals. |
| Tests | Runner, `inject` usage, fixtures, schema-negative cases and any real-socket tests. |
| Deployment | Container command, replicas, probes and graceful-shutdown handling. |

Read-only discovery commands (the user runs builds and tests):

```bash
node --version
npm ls fastify fastify-plugin --depth=0
rg -n "\.register\(|fastify-plugin|decorate|addHook|setErrorHandler|setNotFoundHandler" src/
rg -n "schema:|response:|addSchema|setValidatorCompiler" src/
```

If the lockfile and `package.json` disagree, treat the lockfile as the installed truth and say so.

## Workflow

1. **Inventory the stack.** Record Fastify, Node, plugin and schema-tool versions, plus the logger and test runner.
2. **Classify the task.** Decide whether it is structure/encapsulation, contract/validation, or runtime/operations. Name the primary child and the cross-domain skill that owns any underlying decision.
3. **Trace the lifecycle for the affected route.** List the plugin scope, hooks, validation, serialization and error handler that apply. Check decorator visibility and registration order.
4. **Choose the smallest change.** Add a scoped plugin, a route schema or a hook at the owning scope. Do not change global behavior to fix one route.
5. **Preserve contracts.** Keep public response fields, status codes and error shapes unless the task explicitly changes them. Treat schema definitions as application code; they compile with `new Function()`.
6. **Implement and verify.** Add an `inject` test for the happy path and a schema-negative test. Run typecheck, lint and the focused suite. Use a real server only when the behavior needs a socket.
7. **Report.** State the version, the plugin/schema change, compatibility risk, the exact evidence and what was not measured.

### Child selection

| Primary question | Child | Select when |
|---|---|---|
| Which instance sees this decorator or hook, and in what order? | `fastify-architecture` | Visibility, plugin structure, hook scope, startup/shutdown lifecycle |
| Why is input accepted/rejected, or why is an output field missing? | `fastify-contracts` | JSON Schema, Ajv, serialization, shared schemas, OpenAPI |
| Why is the service hard to operate? | `fastify-operations` | Pino, metrics, health, shutdown, security plugins, benchmarks |

Cross-domain composition, only as required: `backend`/`backend-http-api` for HTTP semantics; `nodejs`/`nodejs-runtime` for process behavior; `typescript`/`typescript-contracts` for typed handlers and schemas; `api-design`/`api-design-rest` for resources and errors; `authentication`/`authentication-authorization` for policy; `database`/`database-transactions` for persistence; `message-queues` (planned) for background work; `testing`/`testing-integration` for strategy; `observability` for telemetry. Do not load all of them for one route.

### Baseline review

A production-ready baseline has:

- feature plugins that are encapsulated by default, with `fastify-plugin` reserved for genuinely global infrastructure;
- explicit route schemas for params, body, query and responses where a public contract exists;
- one consistent error shape and a deliberate not-found handler;
- validated configuration, loaded before consumers;
- a logger with redaction for authorization headers, cookies and personal data;
- body, connection and handler timeouts set from the deployment topology;
- health and readiness routes that do not trigger expensive work;
- `onClose` cleanup and an awaited `fastify.close()` on `SIGTERM`;
- `inject` tests including at least one schema-negative case.

## Correctness, security, performance and operations

**Correctness.** Plugins are a directed acyclic graph, not a middleware list. A child inherits parent decorators; a parent and siblings do not see a child's decorators. Register infrastructure before consumers. Await registration or `ready()` before reading decorators. Response schemas are contracts: omitting one can leak fields, and adding one can strip fields the handler returned.

**Security.** Fastify's Ajv baseline includes coercion and `removeAdditional`, which can hide malformed input instead of rejecting it; review it rather than assuming strictness. Validation error bodies can expose schema details. `trustProxy` must match the real proxy chain; hop-count trust is unsafe when the origin is reachable. Redact `authorization`, `cookie` and sensitive body fields. Enable request logging deliberately, not by accident, and never log secrets.

**Performance.** Schema compilation is a startup cost; response serialization is a per-request win. Do not remove response schemas to "return everything". Do not benchmark different hardware, payloads or warmup states and present it as framework superiority. Body limits, connection limits and handler timeouts protect the process; keep them bounded.

**Operations.** Run one process per container unless the platform cannot replicate. Forward `SIGTERM`, stop accepting, drain in flight, await `fastify.close()`, and let `onClose` release pools. Separate liveness from readiness. Log the resolved Fastify and Node versions at startup. Keep plugin versions compatible with the installed major; do not mix v4 plugins into a v5 app.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Plugins treated as Express middleware | Decorator missing in a sibling; hook order surprises | Draw the instance tree; respect encapsulation |
| Wrong major assumptions | v4 plugin APIs in a v5 app, or mixed `@fastify/*` majors | Discover versions; pin compatible majors |
| Missing response schema | Internal fields exposed or serialization differs from docs | Add a response schema and a contract test |
| Coercion hides bad input | Strings silently become numbers; extra fields removed | Review Ajv options; add schema-negative tests |
| Global decorator in a scoped plugin | Undefined in parent or sibling | Move to a `fastify-plugin` infrastructure module or restructure |
| Hook at the wrong scope | Runs for static/health but not API, or vice versa | Register at the owning plugin; verify with `inject` |
| Logger leak | Authorization or cookie values in logs | Add Pino redaction and test the serializer |
| Shutdown not awaited | `onClose` never runs; pools leak | Await `fastify.close()` on `SIGTERM` |
| Missing limits | Large bodies or slow requests exhaust memory | Set `bodyLimit`, `requestTimeout`, `handlerTimeout` |
| Unmeasured performance claim | Benchmark without baseline or environment | Report method and numbers, or mark unverified |

When the version or plugin compatibility cannot be established, stop and report a blocker rather than guessing.

## Verification and completion criteria

Use the project's commands; do not claim a run that did not happen.

- `inject` test for the changed route, asserting status, headers and body.
- Schema-negative test for a missing or invalid field, asserting 400 and the error shape.
- Serialization test for the response contract, including fields that must not appear.
- Scope test when decorators or hooks change: one route that sees the dependency and one sibling that must not.
- Typecheck, lint and the focused test suite.
- Startup check: `fastify.printRoutes()` or `printPlugins()` output reviewed where useful.
- Shutdown check when lifecycle changed: send a request, terminate, assert drain and `onClose`.

Complete when:

- installed Fastify and plugin majors are named;
- encapsulation is deliberate and the scope owner is identified;
- the route schema and serialization impact are shown;
- children are selected with reasons, not all loaded;
- a schema-negative test exists for contract changes;
- no performance or production claim is made without measurement.

## Related first-party skills

Children, advisory and independently selectable:

- `fastify-architecture` — encapsulation, plugins, decorators, hooks and lifecycle.
- `fastify-contracts` — JSON Schema, Ajv, serialization, shared schemas and OpenAPI.
- `fastify-operations` — Pino, health, shutdown, security plugins and benchmarks.

Cross-domain, only as required: `backend`, `backend-http-api`, `backend-architecture`; `nodejs`, `nodejs-runtime`; `typescript`, `typescript-contracts`; `api-design`, `api-design-rest`; `authentication`, `authentication-authorization`; `database`, `database-transactions`; `message-queues` (planned); `testing`, `testing-integration`; `observability`, `observability-logging`; `devops-deployment`, `docker`, `kubernetes`.

## External recommendations

None. The `fastify` family records no external recommendation for this skill. Use the official Fastify documentation for the installed major and the installed plugin repositories. Plugin compatibility is verified from package metadata, not from a recommendation.

## Sources

- Fastify 5.12.8 documentation, *Plugins* (register creates a scope; `fastify-plugin`; prefixes; async registration; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Plugins/
- Fastify 5.12.8, *Hooks* (request/reply and application hooks, scope, route-level hooks; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Hooks/
- Fastify 5.12.8, *Validation and Serialization* (Ajv v8, fast-json-stringify, baseline options, response schemas; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/
- Fastify 5.12.8, *Server* (bodyLimit 1 MiB, pluginTimeout, timeouts, `trustProxy`, `close`; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Server/
- Fastify 5.12.8, *Logging* (Pino, serializers, redaction; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Logging/
- Fastify 5.12.8, *Testing* (`inject`, app/server split, `close`; accessed 2026-12-08): https://fastify.dev/docs/latest/Guides/Testing/
- npm registry metadata (fastify 5.12.8 latest, 6.0.0-alpha.6 next; fastify-plugin 6.0.1; checked 2026-12-08): https://registry.npmjs.org/fastify

Version-dependent note: Fastify 6 changes content-type and validation behavior. Confirm the installed major and every plugin's peer range before applying an example.

## Reference map

| File | Load when |
|---|---|
| [Plugin and lifecycle model](references/plugin-model.md) | Mapping the instance tree, register order, encapsulation, decorators and hooks. |
| [Contracts and serialization](references/contracts-and-serialization.md) | Reviewing route schemas, Ajv behavior, response serialization and shared schemas. |
| [Operations and testing](references/operations-and-testing.md) | Configuring logging, limits, health, shutdown and `inject` tests. |
| [Sources and version notes](references/sources.md) | Checking a version-gated option or recording what a review covered. |
