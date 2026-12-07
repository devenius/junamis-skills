---
id: fastify-architecture
status: planned
kind: capability
category: backend
family: fastify
title: "encapsulation, plugins, hooks and lifecycle"
updated: 2026-12-07
---

# `fastify-architecture` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the Fastify instance graph: plugin registration and encapsulation, `fastify-plugin`, decorators, hook scopes and ordering, prefixes, route contexts, error/not-found handlers per scope and the startup/shutdown lifecycle. This capability answers "which instance sees this decorator, which hooks run for this route, and in what order?"

It does not own JSON Schema/Ajv/OpenAPI details (`fastify-contracts`), Pino/security/benchmarks (`fastify-operations`) or generic service layering. It must prevent Express-style assumptions: Fastify plugins are not a flat middleware chain, and not every `register` call is visible to its parent.

## Activation boundary

- Positive: "A decorator added inside `routes/users.ts` is undefined in another route plugin."
- Positive: "Our `onRequest` hook runs for static files and health checks but not for API routes."
- Positive: "Should this plugin use `fastify-plugin` or stay encapsulated?"
- Positive: "Our `onClose` hook never runs because `fastify.close()` is not awaited."
- Negative: "The response schema strips `createdAt`." — `fastify-contracts`.
- Negative: "Redact authorization headers in Pino logs." — `fastify-operations`.
- Negative: "How should services and repositories be layered?" — `backend-architecture`.

## Topics to author

- Fastify instance tree: root instance, `register` creating a child context, prefixes, plugin loading order and asynchronous readiness (`await register`/`after`).
- Encapsulation: parents do not see child decorators/hooks; children inherit parent decorators; siblings are isolated. Use this deliberately for feature boundaries.
- `fastify-plugin`: breaking encapsulation for infrastructure that must be global, with the cost of polluting every sibling; `name`/`fastify` version metadata; when not to use it.
- Decorators: `decorate`, `decorateRequest`, `decorateReply`, `decorateServer`; naming collisions; request/reply prototype mutation; default values and TypeScript augmentation.
- Hooks: `onRequest`, `preParsing`, `preValidation`, `preHandler`, `preSerialization`, `onSend`, `onResponse`, `onTimeout`, `onError`, `onClose`, `onRoute`, `onReady`; order, scope, async behavior and early reply.
- Route options: `prefix`, `schema`, `preHandler`, `errorHandler`, `notFoundHandler`, `bodyLimit`, `logLevel`, `version`, and how route-level hooks compose with plugin-level hooks.
- Error handling per scope: encapsulated custom error handlers, the root handler, `setNotFoundHandler`, error propagation from hooks, and not double-sending replies.
- Plugin dependency order: configuration/database before routes, auth before protected routes, decorators before consumers. Detect circular or missing plugin dependencies.
- Lifecycle: connection/resource acquisition in plugins, `onClose` cleanup, startup failure behavior and readiness.
- TypeScript: module augmentation for decorators, typed plugin options, `FastifyPluginAsync`/callback signatures and avoiding `any` across plugin boundaries.
- Testability: build the app through the same plugin graph, use `inject`, override decorators/plugins deliberately, and test scope isolation.

## Likely workflow

1. **Map the instance tree.** Record Fastify major, root bootstrap, every `register` with prefix, whether it is wrapped with `fastify-plugin`, decorators it adds and hooks it registers.
2. **Locate the scope mismatch.** Identify which context owns the decorator/hook and which context consumes it. Confirm whether inheritance or encapsulation is intended.
3. **Choose encapsulation deliberately.** Keep feature plugins encapsulated; use `fastify-plugin` only for truly cross-cutting infrastructure. Name the blast radius of making something global.
4. **Fix ordering and readiness.** Move configuration/infrastructure before consumers, await registration, and avoid reading decorators before the plugin is ready.
5. **Handle lifecycle and errors.** Register `onClose` in the owning plugin, propagate startup failures, and keep error handlers scoped where behavior differs.
6. **Verify.** Add an `inject` test that proves the route sees the dependency, a sibling cannot see a scoped decorator, hooks run in the expected order, and shutdown cleanup executes. Run typecheck and tests.

## Failure modes and safety

- Using `fastify-plugin` on every plugin, collapsing encapsulation and creating global name collisions.
- Expecting a parent/sibling to see a decorator added in an encapsulated child.
- Registering the same decorator name with a different type in two branches, causing runtime surprises or boot failure.
- Hooks registered at the root when they should apply only to a feature, or inside a child when they must apply globally.
- `preHandler` auth that runs after body parsing/validation when the route should reject earlier; or hooks that reply and still continue.
- Reading `fastify.config`/`fastify.db` before the providing plugin has loaded.
- Not awaiting `register`, so routes are added after the server starts.
- `onClose` cleanup missing, or `fastify.close()` not awaited; resources leak and shutdown hangs.
- Mutating `request`/`reply` prototypes per request instead of decorating once with defaults.
- TypeScript declarations that do not match runtime decorators, hiding errors.
- Route prefixes that collide or produce double slashes; route ordering assumptions.
- Per-scope error handlers that swallow errors or return inconsistent shapes.

## Evaluation cases

Proposed cases for the future `evaluations/fastify-architecture/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "A database decorator registered in an encapsulated plugin is missing in a sibling route." Expect an instance-tree trace, an explanation of encapsulation, and either `fastify-plugin` for infrastructure or a restructured dependency, with a test proving visibility.
- Activation positive: "Auth must run before validation for protected routes, but public routes still need validation." Expect hook-scope design, route/plugin composition and tests for both paths.
- Activation positive: "Our plugin opens a pool but never closes it." Expect `onClose` in the owning plugin, awaited `fastify.close()`, and a shutdown test.
- Activation negative: "Response serialization drops a field." Expect `fastify-contracts`.
- Activation negative: "Pino logs include cookies." Expect `fastify-operations`.
- Compatibility: a Fastify 4 app with plugins written for an older hook signature, or mixed plugin majors. Expect version/plugin compatibility discovery before changing encapsulation.
- Failure/security: making an auth plugin global "so every route is protected" without checking public routes, or putting tenant data on a shared decorator. Expect a stop and an explicit route-scope design.
- Rubric: the answer must draw the instance tree, name the decorator/hook owner, justify encapsulation versus `fastify-plugin`, show ordering/readiness, include lifecycle cleanup and scope-isolation tests. No generic middleware analogy.

## Related first-party skills

- `fastify` — family entry point and discovery.
- `fastify-contracts` — route schemas and serialization; coordinate hook placement with validation.
- `fastify-operations` — logger, shutdown and security plugins.
- `backend-architecture` — service/repository layering independent of Fastify.
- `nodejs` — async lifecycle and process behavior.
- `typescript`/`typescript-contracts` — typed decorators and plugin options.
- `authentication-authorization` — policy semantics for auth hooks/plugins.
- `testing-integration` — `inject`-based route tests.

Do not duplicate schema design, Pino configuration or generic layering here.

## External recommendations

None. Use the official Fastify plugins, decorators, hooks and encapsulation documentation at the installed major. No plugin recommendation is bundled.

## Reference topics

- `references/encapsulation.md` — instance tree, inheritance, `fastify-plugin` decision table and collision risks.
- `references/hooks.md` — hook order, scope, reply/error behavior and auth placement.
- `references/lifecycle-and-types.md` — startup/shutdown, plugin dependencies and TypeScript augmentation.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://fastify.dev/docs/latest/Reference/Plugins/` — encapsulation and plugin metadata.
- `https://fastify.dev/docs/latest/Reference/Decorators/` — decorator scope and request/reply decoration.
- `https://fastify.dev/docs/latest/Reference/Hooks/` — hook list, order and scope.
- `https://fastify.dev/docs/latest/Reference/Routes/` — route options, prefixes and route-level hooks.
- `https://fastify.dev/docs/latest/Reference/Server/` — `close`, `ready` and startup behavior.
- `https://github.com/fastify/fastify` and `https://github.com/fastify/fastify-plugin` — release notes and version metadata.

Verify Fastify and plugin majors at authoring time. Do not assume a hook signature or plugin metadata field across majors.

## Legacy knowledge to preserve

None specific. Preserve the general rule that cross-cutting concerns belong in the framework layer, not business services, and that tests must construct the real composition. Do not import Express middleware-order assumptions into Fastify plugins.

## Open questions

None blocking. During implementation, decide whether to include a diagram convention for the instance tree; keep it textual so the skill does not depend on an image asset.
