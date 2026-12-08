# Sources and version notes

## When to load this reference

Load when a claim depends on the Fastify major, a plugin version, a documented default or Node.js behavior, or when recording what a review actually inspected.

## Version anchors

| Component | Anchor at authoring | Note |
|---|---|---|
| Fastify | 5.12.8 (2026-11-02) | Stable. 6.0.0 was at alpha.6 and changes content-type and validation behavior. |
| fastify-plugin | 6.0.1 | Peer range must match the installed Fastify major. |
| Node.js | 26.14.0 | Authoring environment; check `engines` and the deployed image. |
| Ajv | v8 (bundled by Fastify 5) | Custom plugins must match the bundled major. |
| fast-json-stringify | Bundled by Fastify 5 | Response serialization; options via `serializerOpts`. |
| Pino | Bundled through Fastify logging | Redaction and serializers are Pino options. |

Do not present this table as the project's inventory. Read `package.json` and the lockfile, then `npm ls fastify fastify-plugin`.

## Sources consulted (opened 2026-12-08)

| Source | Relevant content |
|---|---|
| Fastify, *Plugins* | `register` creates a scope; inheritance; `fastify-plugin`; prefix behavior; async registration and `after`/`ready`. |
| Fastify, *Hooks* | Request/reply and application hooks; execution order; scope (all except `onClose`); route-level hooks; early reply rules. |
| Fastify, *Validation and Serialization* | Ajv v8; fast-json-stringify; baseline options; content-type validation; response schemas; validation error shape. |
| Fastify, *Server* | `bodyLimit` 1 MiB, `pluginTimeout` 10 s, `keepAliveTimeout` 72 s, `requestTimeout` 0, `handlerTimeout` 0, `trustProxy` false, `close`. |
| Fastify, *Logging* | Logging disabled by default; Pino; serializers; redaction. |
| Fastify, *Testing* | App/server split; `inject`; `close`; real-server alternatives. |
| Fastify, *Decorators* | Scope, duplicate-name errors, reference-type rejection, `getDecorator`/`setDecorator`. |
| npm registry | `fastify` dist-tags: latest 5.12.8, next 6.0.0-alpha.6; `fastify-plugin` 6.0.1. |

## Claims verified at the checked date

- `register` creates a new scope; `fastify-plugin` removes the scope boundary and makes `prefix` ineffective for wrapped routes.
- Every hook except `onClose` is encapsulated; `onClose` hooks run child-first.
- `onListen` does not run for `inject()` or `ready()`.
- Route-level hooks run after shared hooks in the same category.
- Fastify 5 uses Ajv v8 and fast-json-stringify; the documented Ajv baseline includes `coerceTypes: 'array'`, `useDefaults: true`, `removeAdditional: true`, `allErrors: false`.
- `bodyLimit` defaults to 1 MiB; `pluginTimeout` to 10 s; `keepAliveTimeout` to 72 s; `requestTimeout` and `handlerTimeout` to 0.
- `handlerTimeout` sends 503 and aborts `request.signal`, but handler work is cooperative.
- Logging is disabled by default and cannot be enabled at runtime.
- `inject` waits for plugin boot and uses light-my-request.

## Version-sensitive advice

| Advice | Check before use |
|---|---|
| Any `@fastify/*` plugin | Peer range against the installed Fastify major |
| Schema `content` behavior | Fastify 6 changes content-type/validation behavior |
| `handlerTimeout` | Confirm it exists in the installed 5.x minor |
| `trustProxy` accepting a number | Hop-count trust is documented as unsafe; use IP/CIDR |
| `fastify-plugin` metadata | `name`/version fields differ across majors |
| Node signal semantics | Target Node line; see `nodejs-runtime` |
| Pino redaction paths | Pino major bundled with Fastify |

## What does not count as evidence

- A blog post or this file as proof of runtime behavior.
- A plugin version guessed from `package.json` without the lockfile.
- A benchmark with different hardware, payloads, warmup or run count.
- A green route test that never awaited `close()`.
- A production-readiness claim without health, shutdown and error-shape checks.
- A schema review that ignores response serialization.
- Example snippets in this skill: they are illustrative and were not executed as project tests.

## Recording a review

```text
Skill: fastify
Versions: <fastify, fastify-plugin, node, key @fastify/*>
Plugins: <register tree summary; fp vs encapsulated>
Schema strategy: <JSON Schema | TypeBox | Zod | other>
Primary child: <architecture | contracts | operations>
Change: <scoped plugin | schema | hook | runtime option>
Evidence: <inject tests run by the user, typecheck, lint>
Not verified: <benchmark, production, plugin path>
```

Update only with sources actually opened; keep the checked date.
