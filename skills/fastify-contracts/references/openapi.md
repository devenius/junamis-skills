# OpenAPI

## When to load this reference

Load when adding `@fastify/swagger`, publishing an API reference, hiding internal routes, mapping authentication schemes, or checking that the generated OpenAPI document agrees with runtime validation and response serialization. Load before exposing documentation in production.

## What the plugin actually does

`@fastify/swagger` builds an OpenAPI (or Swagger 2.0) document from route schemas and route metadata. It does not validate requests or serialize responses. The runtime contract remains the compiled Ajv and `fast-json-stringify` functions attached to each route.

That means two failure directions:

- the document can describe a field or status that the route does not enforce;
- the route can enforce a constraint that the document does not show.

Both are contract defects, but only the second is usually visible to clients after integration.

## Compatibility

Check the installed versions before configuring anything.

| Package | Installed major | Fastify compatibility |
|---|---|---|
| `@fastify/swagger` | 9.x or later | Fastify 5.x |
| `@fastify/swagger` | 7.x or 8.x | Fastify 4.x |
| `@fastify/swagger-ui` | 5.x | Fastify 5.x with `@fastify/swagger` 9.x |

These are documented tables, not universal truths for forks or prereleases. Read the installed `peerDependencies` and release notes.

## Minimal shape

A typical Fastify 5 setup registers the generator, supplies `openapi` metadata, registers the UI separately, and exposes the document through `fastify.swagger()`.

```js
await app.register(import('@fastify/swagger'), {
  openapi: {
    openapi: '3.0.0',
    info: { title: 'Example API', version: '1.0.0' },
    components: {
      securitySchemes: {
        bearer: { type: 'http', scheme: 'bearer' }
      }
    }
  }
})

await app.register(import('@fastify/swagger-ui'), {
  routePrefix: '/documentation'
})
```

Do not copy the version string or plugin major from an example without reading the installed package. The UI's default `routePrefix` is `/documentation` in the current documentation; confirm the installed version.

## Route metadata

| Field | Purpose | Placement |
|---|---|---|
| `summary` | Short operation label | Route schema |
| `description` | Longer behavior, preconditions, side effects | Route schema |
| `tags` | Grouping in the UI and generated clients | Route schema |
| `operationId` | Stable client method name | Route schema |
| `security` | Security scheme references | Route schema |
| `deprecated` | Signals retirement | Route schema |
| `hide` | Excludes the route from the document | Route schema or `transform` |
| `examples` | Illustrative payloads | Media type or schema |

Use operation IDs that remain stable when the URL changes. A generated SDK treats a renamed operation ID as a breaking change even if the path is the same.

## Hiding and exposure

- Mark internal, debug, health and admin routes with `hide: true` or the configured hidden tag.
- Do not rely on hiding alone as authorization. A hidden route is still reachable if it is registered.
- The UI is a static site plus a specification endpoint. Put it behind authentication, an internal network, or disable it in production unless public documentation is an explicit product decision.
- If the document is public, review it for internal hostnames, example credentials, tenant identifiers, admin paths and unfiltered error schemas.
- A `transform` function can hide routes by URL or version and can rewrite the documented URL. It runs in dynamic mode; verify the installed plugin mode.
- `transformSpecification` on the UI can filter the document per request. It is not a substitute for hiding routes at generation time.

## Schema transformation

`@fastify/swagger` documents JSON Schema route schemas. If the project uses Zod, Joi or another provider, either:

1. convert to JSON Schema before attaching the schema to the route, so runtime and documentation share one schema; or
2. use a `transform` that converts the schema for documentation only, and accept that runtime validation may differ.

Option 1 is preferred. Option 2 creates two sources of truth and needs a drift test.

## Versioning in the document

Fastify 5 version constraints are declared on the route with `constraints: { version: '1.2.0' }` and matched from `Accept-Version`. A single document can only show one version at a time unless the generator is run per version or the transform filters routes.

Decide one of these and record it:

- one document per major version, generated from the same route tree with a version filter;
- a single document for the current version, with older versions documented separately;
- prefix-based versioning (`/v1`, `/v2`) with all routes visible and clearly tagged.

A document that lists two versions under the same path without distinction is worse than no versioning.

## Drift checks

Add a deterministic check to CI or the release checklist:

1. Build the app and call `fastify.swagger()` with `app.ready()`.
2. Write the document to a file and compare it with the reviewed baseline.
3. Fail on removed paths, removed required fields, narrowed enums, changed types and newly required request fields unless the change is explicitly approved.
4. Assert that internal routes are absent and that every public route has a summary, operation ID and error response.
5. Validate the document against the OpenAPI schema for the declared version.
6. Optionally generate a client or run a contract test against a built server.

A snapshot alone is not enough: it detects change, not correctness. Pair it with a runtime test that sends the documented valid and invalid payloads.

## Common documentation defects

| Defect | Cause | Fix |
|---|---|---|
| Document says optional, runtime rejects absence | `required` differs between schema and transform | Use one schema; regenerate and test |
| Document shows a free string, runtime has an enum | Enum added at runtime but not in the documented schema | Align sources; add an enum drift test |
| Error responses undocumented | Only success schemas declared | Add the shared error schema to each status |
| Security scheme shown but not enforced | `security` is metadata only | Enforce authentication in a hook or guard; document the real scheme |
| Internal route visible | No `hide`, or transform not applied | Hide at registration; test the generated document |
| UI available publicly with secrets in examples | Default exposure and copied examples | Authenticate or disable; scrub examples |
| Different API version shown than served | Version filter missing | Generate per version; test with `Accept-Version` |

## Sources

- `@fastify/swagger` README, compatibility table, `transform`, hidden routes and `fastify.swagger()`, https://github.com/fastify/fastify-swagger — accessed 2026-12-08.
- `@fastify/swagger-ui` README, `routePrefix`, `uiHooks`, `transformSpecification` and security note, https://github.com/fastify/fastify-swagger-ui — accessed 2026-12-08.
- Fastify, *Routes* (version constraints and `Accept-Version`), v5.12.8 docs, https://fastify.dev/docs/latest/Reference/Routes/ — accessed 2026-12-08.
- OpenAPI Initiative, *OpenAPI Specification*, https://spec.openapis.org/oas/latest.html — accessed 2026-12-08.
