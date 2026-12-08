---
name: fastify-architecture
description: "Structure a Fastify application around its instance graph: app and feature plugins, encapsulation, fastify-plugin boundaries, decorators, hook scope and ordering, prefixes, per-scope error handling, configuration loading, startup/shutdown lifecycle and TypeScript augmentation. Use when a decorator is missing in a sibling, a hook runs for the wrong routes, a plugin opens a resource it never closes, or a growing service needs clear dependency boundaries. Does not own schema design, logging configuration or generic layering."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: fastify
  category: backend
  kind: capability
---

# Fastify architecture

Fastify's architecture is its instance graph. Each `register` call creates a child scope; children inherit ancestors, parents cannot see children, and siblings are isolated. Decorators, hooks, prefixes, error handlers and shutdown cleanup are all placed relative to that graph. Getting the graph right makes the rest of the framework predictable; getting it wrong produces bugs that look like framework defects but are scope mistakes.

## Purpose and activation

Activate when the task is to:

- explain why a decorator, hook or error handler is missing in one route and present in another;
- decide whether a plugin should use `fastify-plugin` or remain encapsulated;
- design app and feature plugin structure for a growing service;
- place authentication, tenant context or request decoration at the correct scope;
- order configuration, database, auth and route plugins so consumers see their dependencies;
- fix startup readiness (`register` not awaited, decorator read too early);
- ensure pools, clients and timers are released through `onClose` and awaited `fastify.close()`;
- type decorators, plugin options and request/reply augmentation in TypeScript.

Outcome: a drawn instance tree, an explicit encapsulation decision per plugin, hooks at the owning scope, a lifecycle cleanup path, and tests that prove visibility and ordering.

## When not to use

- The question is request/response schemas, Ajv behavior, serialization or OpenAPI: use `fastify-contracts`.
- The question is Pino redaction, metrics, security plugins, benchmarks or container operations: use `fastify-operations`.
- The task is generic service/repository layering independent of Fastify: use `backend-architecture`.
- The task is Node.js event-loop, stream or signal behavior below the framework: use `nodejs-runtime`.
- The task is Express middleware order or another framework: use that framework's skill.
- The task is authentication policy itself: use `authentication-authorization`; this skill places the hook, not the policy.
- The task is choosing a database, broker or deployment platform: use `database`, `message-queues` (planned) or `devops`.
- A broad Fastify review where the child is not yet known: start with `fastify`.
- Users are failing now: stabilise and roll back with `reliability-incident-response`.

## Project discovery

Record before changing structure:

| Area | Evidence |
|---|---|
| Bootstrap | Entry file, `Fastify(options)`, `listen` call, signal handling, app factory versus singleton. |
| Plugin tree | Every `register` with prefix and options; whether it is wrapped in `fastify-plugin`; nested registrations. |
| Decorators | Name, type, owning scope, consumers, `decorateRequest`/`decorateReply` defaults. |
| Hooks | Hook name, registration scope, route-level hooks, ordering assumptions. |
| Config | Where configuration is read and validated, and which plugin exposes it. |
| Errors | Root `setErrorHandler`, scoped handlers, `setNotFoundHandler`, error shape. |
| Lifecycle | Resources acquired per plugin, `onClose`/`preClose` hooks, `pluginTimeout`, startup failure behavior. |
| TypeScript | Module augmentation, plugin option types, `FastifyPluginAsync` signatures, `any` leaks. |
| Tests | How the app is built, `inject` scope tests, shutdown tests, typecheck command. |

Read-only discovery commands (the user runs builds and tests):

```bash
npm ls fastify fastify-plugin --depth=0
rg -n "register\(|fastify-plugin|decorate(Request|Reply)?\(|addHook\(" src/
rg -n "setErrorHandler|setNotFoundHandler|onClose|preClose|pluginTimeout" src/
rg -n "declare module 'fastify'|FastifyPluginAsync|FastifyInstance" src/
```

Draw the tree as text. If you cannot draw it, you do not yet understand the app.

## Workflow

1. **Map the instance tree.** For each plugin record: prefix, encapsulation (wrapped or not), decorators added, hooks added, resources acquired, and who consumes them.
2. **Locate the scope mismatch.** Identify the context that owns the decorator or hook and the context that consumes it. Confirm whether inheritance or isolation was intended.
3. **Choose encapsulation deliberately.** Keep feature plugins encapsulated. Use `fastify-plugin` only for infrastructure every route needs. Name the blast radius of making something global.
4. **Fix ordering and readiness.** Register config, then clients/pools, then auth, then routes. Await where finalization matters. Never read a decorator before its provider has loaded.
5. **Place hooks at the owning scope.** Auth before validation only where required; route-level hooks for one route; plugin-level hooks for a feature. Do not register a global hook to fix one route.
6. **Handle lifecycle and errors.** Acquire in the plugin, release in its `onClose`, propagate startup failures, and keep scoped error handlers consistent with the public error shape.
7. **Type the boundary.** Augment `FastifyInstance`, `FastifyRequest` or `FastifyReply` next to the decorator. Type plugin options explicitly. Avoid `any` across plugin boundaries.
8. **Verify.** Add `inject` tests proving the route sees its dependency, a sibling cannot see a scoped decorator, hooks run in the expected order, and shutdown cleanup executes. Run typecheck, lint and tests.

### Encapsulation decision

| Question | `fastify-plugin` | Encapsulated |
|---|---|---|
| Must every route see the decorator? | Yes | No |
| Does the plugin own routes for one feature? | No | Yes |
| Does it add an auth or tenant hook for one area? | No | Yes |
| Is it a shared pool, config or metrics client? | Usually yes | Sometimes, if only a subtree needs it |
| Does it override an error or not-found handler for a subtree? | No | Yes |
| Are you publishing it as a reusable plugin? | Often yes | Sometimes |

`fastify-plugin` collapses the scope, so the decorator becomes global and can collide. `prefix` is ignored for routes wrapped with it. Use `name` and a Fastify version range in the metadata so incompatible installs fail at boot.

### Hook placement

| Need | Hook | Scope |
|---|---|---|
| Reject unauthenticated requests early | `onRequest` | Protected feature plugin or route |
| Reject before body validation | `preValidation` | Protected feature plugin |
| Enrich request after validation | `preHandler` | Feature plugin |
| Transform the response payload | `preSerialization` | Feature or route |
| Add headers or sign the body | `onSend` | Plugin or route |
| Log after completion | `onResponse` | Root or plugin |
| Release a resource | `onClose` | Owning plugin |
| Close WebSockets/SSE before `server.close()` | `preClose` | Owning plugin |
| Modify route options as they register | `onRoute` | Plugin that owns the routes |

### Decision points

- **Global or scoped?** Default scoped. Global only for infrastructure with a single owner and no tenant or feature semantics.
- **One plugin or several?** One plugin per bounded feature; separate plugin for infrastructure. A plugin that does config, DB, auth and routes is untestable.
- **Decorator or hook assignment?** Decorate the shape once, assign the request value in a hook. Never mutate the request prototype per request.
- **Await `register` or not?** Await when the next line reads a decorator or route from that subtree; otherwise let `ready()` handle ordering.
- **Route-level or plugin-level hook?** Route-level for one endpoint; plugin-level when the rule is a feature invariant.
- **Scoped error handler?** Only when the error shape or mapping genuinely differs; otherwise keep one public shape.

## Correctness, security, performance and operations

**Correctness.** A parent cannot read a child decorator. Registering the same decorator name twice in one scope throws. Reference-type request/reply decorators throw because they would be shared across requests. Async hooks and callback hooks must not be mixed. Replying from a hook stops the chain; in an async hook, `return reply`.

**Security.** A global auth hook protects public routes too. A scoped auth hook can leave a sibling unprotected. Place auth deliberately and test both allowed and denied paths. Tenant state must be per request, never a shared decorator or module-level object. Do not use `request.ip`/`host` for authorization without validating the proxy chain. Global plugins increase blast radius and name-collision risk.

**Performance.** Encapsulation has a startup cost, not a per-request penalty. Global decorators change object shape once; mutating request objects per request deoptimizes property access. Deep plugin trees lengthen boot; `pluginTimeout` bounds it. Do not add hooks that run for every route to solve a single-route problem.

**Operations.** Log the plugin name and version at startup where useful. Fail boot on missing configuration or an unsatisfied decorator dependency. Register `onClose` in the owning plugin; child hooks run before parent hooks. Await `fastify.close()` from `SIGTERM`. Keep startup work out of `onReady` unless it must happen after all routes are known.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| `fastify-plugin` everywhere | Global name collisions; no feature isolation | Keep infrastructure global, features encapsulated |
| Parent expects child decorator | `undefined` at boot or runtime | Move the decorator up, or pass the dependency explicitly |
| Duplicate decorator name | Boot-time throw in the same scope | Rename or place in a child that may shadow |
| Hook at the wrong scope | Protected route unprotected, or health route logged | Move hook to the owning plugin; test both routes |
| Auth after body parsing | Large or invalid bodies processed before rejection | Use `onRequest`/`preValidation` for auth |
| Reply from hook without return | Handler runs twice or `FST_ERR_REP_ALREADY_SENT` | Return `reply`; do not call `done()` in async |
| Reading config/db too early | `undefined` or a crash during registration | Register provider first; use decorator dependencies |
| Unawaited `register` | Routes added after listen or missing | Await `register`/`after`/`ready` |
| Missing `onClose` | Pools and timers leak; shutdown hangs | Add cleanup in the owning plugin; await `close()` |
| Prototype mutation per request | Deoptimization and shared reference bugs | `decorateRequest` once with a default; assign in a hook |
| Type declaration drift | TypeScript says the decorator exists, runtime says no | Augment next to the decorator; typecheck in CI |
| Scoped handler swallows errors | Inconsistent status or no logs | Re-throw or map explicitly; keep a single public shape |

When a scope cannot be inferred from the repository, ask for the bootstrap and the failing route; do not guess the tree.

## Verification and completion criteria

The user runs the commands; record evidence rather than asserting a pass.

- `inject` test: the feature route sees its decorator and hook.
- Scope test: a sibling or parent cannot see the scoped decorator; a public route is unaffected by the feature auth hook.
- Ordering test: an auth rejection happens before validation or handler work where required.
- Lifecycle test: after `close()`, the pool/client is closed once; a deliberately failing `onClose` is reported.
- Startup test: a missing configuration value fails boot with a clear error.
- Typecheck and lint, plus the focused and full test suites.

Complete when:

- the instance tree and each plugin's encapsulation are recorded;
- the decorator/hook owner and consumers are named;
- encapsulation versus `fastify-plugin` is justified with blast radius;
- ordering and readiness are explicit;
- lifecycle cleanup runs in the owning plugin and is awaited;
- TypeScript declarations match runtime decorators;
- scope and shutdown tests exist, or the gap is reported.

## Related first-party skills

- `fastify` — family entry point, stack discovery and child selection.
- `fastify-contracts` — route schemas and serialization; coordinate hook placement with validation.
- `fastify-operations` — Pino, shutdown mechanics, security plugins and benchmarks.
- `backend-architecture` — service and repository layering independent of Fastify.
- `nodejs`, `nodejs-runtime` — async lifecycle, signals and process behavior.
- `typescript`, `typescript-contracts` — typed decorators, plugin options and contracts.
- `authentication-authorization` — policy semantics for auth hooks and plugins.
- `testing`, `testing-integration` — `inject`-based route and scope tests.
- `observability` — startup, hook and shutdown telemetry.
- `devops-deployment`, `docker`, `kubernetes` — process model, probes and termination.

Do not duplicate schema design, Pino configuration or generic layering here.

## External recommendations

None. The `fastify` family records no external recommendation for this skill. Use the official Fastify plugins, decorators, hooks and encapsulation documentation for the installed major, plus the installed `fastify-plugin` metadata. No plugin recommendation is bundled.

## Sources

- Fastify 5.12.8, *Plugins* (encapsulation, DAG, `fastify-plugin`, prefix caveat; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Plugins/
- Fastify 5.12.8, *Decorators* (scope, duplicate names, reference types, `getDecorator`/`setDecorator`; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Decorators/
- Fastify 5.12.8, *Hooks* (order, scope, `onClose` child-first, early reply, `onRoute`; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Hooks/
- Fastify 5.12.8, *Server* (`register`, `after`, `ready`, `close`, `pluginTimeout`, `printPlugins`; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Server/
- Fastify 5.12.8, *Routes* (prefix, route-level hooks, route options; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Routes/
- Fastify 5.12.8, *TypeScript* (module augmentation and typed plugins; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/TypeScript/
- fastify-plugin 6.0.1 (metadata and scope behavior; accessed 2026-12-08): https://github.com/fastify/fastify-plugin

Version-dependent note: hook signatures, plugin metadata and decorator behavior can change across majors. Confirm the installed Fastify and `fastify-plugin` versions.

## Reference map

| File | Load when |
|---|---|
| [Encapsulation and dependency boundaries](references/encapsulation.md) | Drawing the tree, deciding `fastify-plugin`, avoiding collisions and structuring config/clients. |
| [Hooks and error scope](references/hooks.md) | Choosing hook order, placing auth, handling early replies and scoping error handlers. |
| [Lifecycle and TypeScript](references/lifecycle-and-types.md) | Startup ordering, `onClose`, shutdown, typed decorators, plugin options and augmentation. |
| [Sources and version notes](references/sources.md) | Checking a version-gated hook or metadata field, or recording what a review covered. |
