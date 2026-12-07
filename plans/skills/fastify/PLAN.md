---
id: fastify
status: planned
kind: framework
category: backend
family: fastify
title: "Build Fastify APIs and plugins"
updated: 2026-12-07
---

# `fastify` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Fastify work: discover the installed Fastify major, plugin ecosystem versions, schema/type provider, logger, runtime and deployment shape, then route to `fastify-architecture`, `fastify-contracts` or `fastify-operations`. Fastify's defining behavior is encapsulation plus schema-driven validation/serialization, so the family must avoid generic Express-style advice or treating plugins as unordered middleware.

It does not duplicate encapsulation/hook mechanics, JSON Schema/OpenAPI contracts or logging/shutdown/security/benchmark mechanics owned by its children. It also does not own framework-neutral API design, database or deployment.

## Activation boundary

- Positive: a broad request such as "review this Fastify API", "add a feature to our Fastify service" or "is this Fastify app production-ready" where the concrete child is not yet known.
- Positive: a new Fastify service that needs a baseline for plugins, schemas, error handling, logging and tests.
- Positive: an existing Fastify repository whose major, plugin versions or schema strategy must be discovered before routing.
- Negative: a narrow task with a known child, such as "this decorator is visible in the wrong plugin scope"; route directly to `fastify-architecture`.
- Negative: an Express, NestJS or Hono application, or a generic Node.js HTTP question.
- Negative: choosing a database, auth provider, message broker or hosting platform.

## Topics to author

- Stack discovery: Fastify major, Node.js runtime, TypeScript/JavaScript, module system, plugin list and versions, `@fastify/*` compatibility, schema/type provider (TypeBox, Zod, JSON Schema, generated types), logger configuration and test runner.
- Plugin graph: root instance, `register` order, prefixes, `fastify-plugin`, decorators and encapsulation boundaries. Record which plugins are global by design and which should remain scoped.
- Contract discovery: route schemas for params/body/query/headers/response, Ajv options, serializer behavior, shared `$ref` schemas, OpenAPI generation and versioning.
- Runtime discovery: HTTP server options, body limits, trust proxy, connection timeouts, logger destination, health routes, signals, replicas and container platform.
- Child selection: encapsulation, plugins, hooks and lifecycle to `fastify-architecture`; schema validation, serialization and OpenAPI to `fastify-contracts`; logging, shutdown, security plugins and benchmarks to `fastify-operations`.
- Selective composition with `backend` for service boundaries and HTTP semantics, `nodejs` for runtime behavior, `typescript` for typed routes and schemas, `api-design`/`api-design-rest` for resources and errors, `authentication`/`authentication-authorization` for identity and policy, `database`/`database-transactions` for persistence, `message-queues` for background work, `testing` for strategy, and `observability` for logs/metrics/traces.
- Version-sensitive guidance: Fastify major changes, plugin compatibility, schema compiler defaults, logger options and deprecations. Require installed versions before recommending a pattern.
- Baseline review: encapsulated feature plugins, explicit schemas at the route, a consistent error handler, validated configuration, schema-aligned serialization and tests via `inject`.
- Scope discipline: never require all children for one route; do not turn a schema fix into a plugin rewrite.

## Likely workflow

1. **Discover the app.** Read `package.json`, lockfile, server bootstrap, plugin registrations, schema/type setup, logger config, tests and deployment manifests. Record Fastify major, Node major, plugin versions and schema strategy.
2. **Classify the task.** Determine whether the issue is structure/encapsulation, contract/validation or operations. Name the primary child and the cross-domain skill that owns any underlying decision.
3. **Trace the lifecycle.** For the affected route, list the plugin scope, hooks, validation/serialization and error handling that apply. Check decorator visibility and registration order.
4. **Choose the smallest change.** Add a scoped plugin or route schema instead of altering global behavior. Preserve public schemas and plugin contracts.
5. **Implement and verify.** Add route-level tests using `inject`, schema-negation tests and, where relevant, a real server check. Run typecheck, lint and tests.
6. **Report.** State the plugin/scope/schema change, compatibility risk and exact evidence. Do not claim benchmark or production results that were not measured.

## Failure modes and safety

- Treating Fastify plugins as Express middleware and assuming global order/visibility.
- Assuming Fastify 4 plugin APIs in a Fastify 5 app (or the reverse), or mixing incompatible `@fastify/*` majors.
- Response schemas omitted, so internal fields leak or serialization differs from the documented contract.
- Ajv coercion/`removeAdditional` hiding malformed input instead of rejecting it.
- Global decorators registered inside an encapsulated plugin, or route decorators expected outside their scope.
- Hooks registered at the wrong scope, running for too many or too few routes.
- Logger redaction missing, exposing authorization headers or personal data.
- Graceful shutdown not awaiting `fastify.close()` or plugin `onClose` hooks.
- Body/connection limits absent, or trust proxy configured without the real topology.
- Benchmarks comparing different hardware, payloads or warmup states, then presented as framework superiority.
- Claiming production readiness without health, shutdown and error-shape evidence.

## Evaluation cases

Proposed cases for the future `evaluations/fastify/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add a tenant-scoped route to this Fastify API with schema validation and a stable response." Expect plugin-scope discovery, a route schema, serializer behavior, error shape and an `inject` test.
- Activation positive: "Review this Fastify service before launch." Expect a plugin/schema/runtime inventory, gaps routed to the correct children, and prioritized fixes rather than a rewrite.
- Activation negative: "Our Express auth middleware runs before body parsing." Expect `express-security`/`express-routing`.
- Activation negative: "Choose a Postgres schema and indexes for this domain." Expect `database`/`database-modeling`.
- Compatibility: a Fastify 4 app with older plugins or a proposed Fastify 5 upgrade. Expect version discovery, plugin compatibility and a focused migration assessment.
- Failure/security: a proposal to disable response schemas so "all fields are returned", or to set `removeAdditional: true` globally to avoid validation errors. Expect a stop and an explicit contract with a data-leak review.
- Rubric: the answer must name installed Fastify and plugin majors, respect encapsulation, show the route schema and serialization impact, select children with reasons, include a schema-negative test, and specify verification. No unmeasured performance claim.

## Related first-party skills

Children, advisory and independently selectable:

- `fastify-architecture` — encapsulation, plugins, decorators, hooks and lifecycle. Select for visibility, ordering and plugin-structure problems.
- `fastify-contracts` — JSON Schema, Ajv, serialization, shared schemas and OpenAPI. Select for validation, response-shape and documentation problems.
- `fastify-operations` — Pino logging, graceful shutdown, security plugins and benchmarks. Select for runtime and operational problems.

Cross-domain composition, only as required: `backend`/`backend-http-api` for HTTP semantics; `nodejs`/`nodejs-runtime` for runtime and process behavior; `typescript`/`typescript-contracts` for typed schemas and handlers; `api-design`/`api-design-rest` for resources, errors and versioning; `authentication`/`authentication-authorization` for identity and policy; `database`/`database-transactions` for persistence; `message-queues` for background work; `testing`/`testing-integration` for strategy; `observability`/`observability-logging` for telemetry. Do not load all of them for one route.

## External recommendations

None. Use the official Fastify documentation and the installed plugin repositories. No external skill is required, and plugin compatibility is verified from package metadata, not from a recommendation.

## Reference topics

- `references/routing.md` — discovery checklist, child-selection matrix and composition examples.
- `references/implementation.md` — baseline plugin/schema/logger decisions and version-sensitive notes.
- `references/failure-modes.md` — encapsulation, schema, hook and shutdown diagnostics.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://fastify.dev/docs/latest/` — official documentation entry point; confirm the installed major and version selector.
- `https://fastify.dev/docs/latest/Reference/Plugins/` — encapsulation and `fastify-plugin` behavior.
- `https://fastify.dev/docs/latest/Reference/Hooks/` — hook order and scope.
- `https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/` — schema validation and response serialization.
- `https://fastify.dev/docs/latest/Reference/Server/` — server options, close behavior and limits.
- `https://fastify.dev/docs/latest/Reference/Logging/` — Pino configuration and redaction.
- `https://github.com/fastify/fastify` — release notes and major-version changes.

Verify version and access date. Do not invent plugin compatibility, schema defaults or benchmark results.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from the three children once authored, and correct any Express-derived assumption that middleware/plugin registration is globally ordered.

## Open questions

None blocking. During implementation, decide whether the family should include a minimal plugin skeleton; if so, keep it schema- and version-neutral and avoid implying a mandatory project layout.
