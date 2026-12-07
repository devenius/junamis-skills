---
name: nestjs-controllers
description: "Design and review the inbound and outbound HTTP contract in NestJS: controller routing, DTOs, ValidationPipe or StandardSchemaValidationPipe policy, parameter coercion, response mapping and serialization, OpenAPI generation, URI or header versioning and HTTP-edge error mapping. Use when endpoints accept unknown fields, return ORM entities or password hashes, expose stale Swagger, shadow routes, or coerce query strings incorrectly. Resource modelling stays in api-design-rest; authentication and authorization policy in nestjs-security."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nestjs
  category: backend
  kind: capability
---

# NestJS controllers and HTTP contracts

## Purpose and activation

Own what an endpoint accepts, what it returns and how Nest enforces that boundary. The deliverable is a written route contract, one runtime-valid DTO per operation, explicit coercion and bounds, a response DTO that names every exposed field, an OpenAPI operation that matches runtime behaviour, a versioning decision, and HTTP-level tests for success and rejection paths.

Activate when:

- A DTO is an `interface` or `type`, so `ValidationPipe` never runs at runtime.
- Unknown JSON fields are silently accepted, or one endpoint strips them while another rejects them.
- A handler returns a TypeORM, Prisma, Drizzle or Mongoose object and leaks `passwordHash`, tenant IDs or internal flags.
- `?limit=1000000`, `?page=-1`, `?ids=...` or a nested filter object can exhaust the process.
- `"false"`, `"0"`, `""` or `"1.0"` produces a surprising value in a query or path parameter.
- Generated Swagger omits error responses, shows the entity instead of the response DTO, or disagrees with runtime validation.
- A catch-all or `:id` route shadows `/me`, `/search` or a versioned route.
- A breaking change needs a URI, header or media-type version while old clients remain.
- An endpoint returns a file or stream and buffers it, or sets headers after the response started.

The task belongs here when the question is **the NestJS request/response boundary and its generated contract**. If the resource model or status policy is still being chosen, use `api-design-rest` first; if the concern is who may call the endpoint, use `nestjs-security`.

## When not to use

- **Authentication, authorization, tenancy or deny-by-default policy.** Use `nestjs-security`; guards and resource checks are not DTO validation.
- **Resource naming, method semantics, status policy, pagination style, problem-details schema or compatibility policy.** Use `api-design-rest` and `api-design-versioning`; this skill implements the chosen contract in Nest.
- **Framework-neutral validation theory, mass-assignment analysis, Unicode and ReDoS limits.** Use `backend-validation`; this skill maps it to the installed Nest validator.
- **HTTP mechanics outside Nest.** Use `backend-http-api` for status/header semantics, CORS, cookies, compression and idempotency mechanics.
- **Queries, transactions, N+1, migrations and tenant filters.** Use `nestjs-persistence` and the `database-*` skills; a controller must not compose queries.
- **Modules, provider scopes, dynamic modules and DI wiring.** Use `nestjs-architecture`.
- **Gateway handshakes, rooms and per-event auth.** Use `nestjs-realtime`; this skill covers HTTP controllers.
- **Test harness design, module overrides and containers.** Use `nestjs-testing`; this skill names the HTTP cases to cover.
- **A live incident.** Stabilize first; resume contract work after recovery.

## Project discovery

Record evidence before editing a controller.

| Area | Evidence to collect |
|---|---|
| Runtime | Installed `@nestjs/core` major, `@nestjs/platform-*` adapter, Node major, TypeScript and decorator metadata settings. |
| Routing | Global prefix, `enableVersioning()` type and defaults, controller mounting, route declaration order, wildcard syntax, trailing-slash policy. |
| Validation | Validator package and version, global pipe registration (`APP_PIPE` or `useGlobalPipes`), `whitelist`, `forbidNonWhitelisted`, `transform`, implicit conversion, custom `exceptionFactory`. |
| DTO conventions | Class versus schema, mapped types imported from `@nestjs/mapped-types` or `@nestjs/swagger`, naming suffixes, shared client types. |
| Serialization | Response DTOs, `ClassSerializerInterceptor` or `StandardSchemaSerializerInterceptor`, `@Exclude`/`@Expose`, `@SerializeOptions`, global interceptor registration. |
| OpenAPI | `@nestjs/swagger` major, CLI plugin options, document factory, path for UI/JSON, security schemes, CI drift check. |
| Errors | Global exception filter, validation error shape, status mapping, machine codes, correlation ID, stack/SQL exposure. |
| Contract clients | Browser, mobile, partner, internal consumers; which cannot change; which parse errors strictly. |
| Collections | Page-size cap, cursor or offset, sort allowlist, filter grammar, count semantics, export path. |
| Files | Upload interceptors, `limits`, storage engine, `StreamableFile`, content disposition, adapter differences. |
| Acceptance | The status/body matrix, OpenAPI diff, leakage scan and boundary tests that prove completion. |

### Version gates

| Installed version | Behaviour that changes the design | Discovery and fallback |
|---|---|---|
| Nest 12 | `routeConflictPolicy` and `routeResolutionStrategy` can detect or resolve shadowed routes at bootstrap; both default to previous behaviour. | On Nest 11 and earlier, order static routes before parameters and add a routing test. Do not cite the options. |
| Nest 12 | `StandardSchemaValidationPipe` and `@Body({ schema })` support Zod, Valibot, ArkType and other Standard Schema libraries in `@nestjs/common`. | On older majors, use `ValidationPipe` with classes or a custom pipe; verify the `schema` parameter option exists. |
| Nest 12 | `StandardSchemaSerializerInterceptor` shapes responses from a schema and fails with `500` on a contract mismatch. | On older majors, use `ClassSerializerInterceptor` with response DTO classes. |
| `@nestjs/swagger` 12 | The CLI plugin can read `@param` tags for query and path descriptions. | On older plugin versions, write `@ApiQuery`/`@ApiParam` explicitly. |
| Nest 12.2 / 12.5 | Multer gains default part, nesting and array-index limits; Fastify multipart rejects prototype-polluting field names and adds equivalent limits. | On older minors, set Multer/adapter `limits` and reject dangerous field names yourself. |

Discovery command: `node -p "require('@nestjs/core/package.json').version"` plus the same for the adapter, validator and `@nestjs/swagger`. Read the lockfile, not the README.

## Workflow

1. **Trace the route end to end.** Client → proxy → Nest middleware → guard → interceptor → pipe → handler → serializer → adapter. Record where the body limit, validation, serialization and error shape are actually applied.
2. **Write the contract first.** For the operation record method, path, path/query parameters, request media type, body schema, success status and shape, failure statuses and codes, authorization precondition, and version. Take status and resource decisions from `api-design-rest`.
3. **Choose the native validator.** Use the stack already installed and registered. Do not add `class-validator` to a project standardized on Zod, or the reverse. See the decision table below.
4. **Design separate DTOs.** Create, replace, patch, query, params and response are different contracts. Derive them with mapped types or schema methods rather than sharing one permissive class.
5. **Make unknown fields explicit.** For public writes prefer rejection; document any stripping. Confirm `whitelist` and `forbidNonWhitelisted` (or `z.strictObject()`) match that policy, and test an injected `role`, `tenantId` and `isAdmin`.
6. **Bound every input.** Cap page size, array length, string length, numeric range and nesting depth. Parse path and query values with `ParseIntPipe`, `ParseUUIDPipe`, `ParseEnumPipe`, `ParseArrayPipe`, `DefaultValuePipe` or the schema, never with truthiness.
7. **Keep the handler thin.** Extract parameters, call one application service, map the result to a response DTO, set the status and headers. No ORM query, transaction or policy decision in the controller.
8. **Map the response explicitly.** Construct a response DTO or apply a schema. Confirm arrays, `null`, dates, `BigInt`, enums and nested relations serialize as the contract says. Never return a persistence entity.
9. **Align OpenAPI.** Add operation ids, tags, examples, error responses and security schemes. Run document generation in CI and diff it; treat a deleted field or narrowed enum as a contract change.
10. **Verify at the HTTP layer.** Exercise success, validation failure, not found, unauthenticated, forbidden, conflict, over-limit and boundary values through the real adapter. Record what was not run.

### Validation stack decision

| Installed stack | Default | Watch for |
|---|---|---|
| `class-validator` + `class-transformer` | DTO classes with decorators; `ValidationPipe` registered once globally | Interfaces and type-only imports erase runtime metadata; arrays need `ParseArrayPipe` or a wrapper class. |
| Standard Schema (Zod, Valibot, ArkType) | Schema object attached with `@Body({ schema })`; `StandardSchemaValidationPipe` globally | `z.object()` strips unknown keys; use `z.strictObject()` to reject. Confirm the pipe exists in the installed major. |
| Custom pipe or hand-written validator | A typed pipe at the parameter boundary, one schema per operation | Re-implementing coercion, unknown-field and error-shape behaviour inconsistently across routes. |
| No runtime validator | Add one before shipping a public write | `class-validator` and Standard Schema can coexist; `ValidationPipe` ignores schema parameters and vice versa. |

### Unknown-field and coercion policy

| Surface | Safe default | Failure if ignored |
|---|---|---|
| Create/replace body | Reject unknown keys with `400`/`422` | Mass assignment of `role`, `ownerId`, `status` or `price`. |
| Patch body | Reject unknown keys; require at least one known field | Silent no-op updates; client believes a change applied. |
| Query object | Reject unknown parameters or document ignored vendor parameters | Cache-key confusion, expensive filters, accidental sorting by an unindexed column. |
| Path parameter | Parse to the declared type and validate its range/format | `"0"`, `"1e9"`, UUID-like strings and encoded separators reaching the service. |
| Array query | Cap item count and parse each item | Memory or database `IN (...)` explosion. |

`transform: true` with implicit conversion converts by declared TypeScript type; it is convenient but can turn `""` or `"0"` into unexpected values. Prefer explicit `Parse*` pipes or schema coercion for security-relevant fields, and test the coercion matrix in [dto-and-pipes](references/dto-and-pipes.md).

```ts
export class ListOrdersQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page = 1;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit = 20;
}

@Get()
findAll(@Query() query: ListOrdersQuery): Promise<OrderPageDto> {
  return this.orders.list(query); // service returns a response DTO, not an entity
}
```

Default page size and maximum belong in the DTO or schema, not only in the service. A `limit` with no upper bound is a resource-exhaustion defect.

### Routes, versions and responses

- Declare static routes before parameter routes on order-sensitive adapters; `/users/me` after `/users/:id` is unreachable. A pipe cannot fix routing because routing chooses the handler first.
- Version at the controller or route with `@Controller({ version: '1' })` or `@Version('1')`; use arrays only for genuinely identical handlers. Keep `VERSION_NEUTRAL` routes (health, discovery) registered after versioned routes that share a path.
- A `POST` defaults to `201`; use `@HttpCode(204)` with no body for deletes, `@HttpCode(200)` for an action that returns a representation, and `@Header('Location', ...)` on creation.
- Return `StreamableFile` for downloads; set `type`, `disposition` and `length` deliberately. Avoid `@Res()` unless you need native response control; with `passthrough: true` Nest still sends the returned value.
- Use `ParseFilePipe`, `MaxFileSizeValidator` and `FileTypeValidator` for uploads, and set interceptor `limits.fileSize` so oversized files are rejected before buffering. Magic-byte checks do not make an uploaded file safe to serve.

## Correctness, security and operations

- **Correctness.** Validation must run on the parsed value, before the service. Defaults apply only when a value is absent, never when it is invalid. The response schema, OpenAPI schema and runtime output must be the same contract. `204` and `304` carry no body. A `201` `Location` must resolve for the same caller.
- **Security.** Treat every body, query, path, header and uploaded file as attacker-controlled. Derive owner, tenant, role, status and money on the server. Reject prototype-pollution keys and cap regex input. Never return an ORM entity; exclusions applied in one handler are not a contract. Do not log bodies, tokens or credentials.
- **Performance.** Bound page size, filter count, array length and string length before the service. Select only the columns the response needs. Stream large downloads with backpressure; do not buffer an export to compute a length. Avoid synchronous CPU work in the request path.
- **Operability.** Log the route template, status, duration and a safe resource id; never the raw URL with secrets or the response body. Emit metrics by route and status class. Keep the OpenAPI document available as a build artifact and diff it on every change. Record the adapter because Express, Fastify and the Node adapter differ on multipart, raw body, query parsing and reply APIs.
- **Version-dependent advice.** Route conflict detection, Standard Schema support, multipart defaults, Swagger plugin comment introspection and serialization interceptors are major-version features. Confirm the installed versions before using an option or claiming a default.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Interface DTO | Invalid body reaches the service | Convert to a class or schema and register the pipe; add a rejection test. |
| Unknown-field drift | One endpoint strips, another rejects | One policy per surface; assert the rejected field is not persisted. |
| Coercion surprise | `"false"` becomes true, `""` becomes `0` | Explicit parsing, schema coercion and a coercion test per security-relevant field. |
| Entity leakage | Response contains `passwordHash`, tenant IDs or relations | Response DTO or schema allowlist; recursive key scan in tests. |
| OpenAPI fiction | Document shows fields the API never returns | Generate from the response DTO; diff document and runtime in CI. |
| Route shadowing | `/users/me` hits `findOne('me')` | Static-before-parameter order; Nest 12 conflict policy or a routing test. |
| Unbounded input | Memory spike, slow query or `IN` explosion | Cap page, array, depth and string length; reject before parsing where possible. |
| Adapter assumption | Multipart or `@Res()` code works on Express, fails on Fastify | Discover the adapter; use `StreamableFile` and adapter-specific upload imports. |
| Double response | Headers set after send, request hangs | Return from the handler; use `passthrough` only when needed; never mix `@Res()` with standard return. |
| Stale version | Client calls `/v1` and gets `/v2` behaviour | Version at controller/route, test each version, keep neutral routes ordered last. |

Diagnostics and evidence for each symptom are in [failure-modes](references/failure-modes.md).

## Verification and completion criteria

- **Route matrix:** for each route assert success, validation failure, malformed syntax, not found, unauthenticated, forbidden, conflict and over-limit where applicable; assert the body code, not only the status.
- **DTO coverage:** every public write has a DTO or schema; send an extra field, a missing required field, `null`, wrong type and a boundary value.
- **Coercion:** for each query/path field send `"0"`, `"false"`, `""`, a repeated parameter, an array, a fractional number and an out-of-range value; assert the stored and returned value.
- **Leakage:** fetch success and error responses and recursively scan keys and values for hashes, internal IDs, stack traces and SQL.
- **OpenAPI:** generate the document, validate it, resolve every `$ref`, and diff it against the previous build; confirm error responses and security schemes are present.
- **Routing:** request every static route that shares a prefix with a parameter route; confirm the intended handler runs. Check `Allow`/`405` where a method is unsupported.
- **Uploads and streaming:** send oversize, wrong type, too many parts and an aborted stream; assert the documented status and that the handler did not buffer the whole payload.
- **Evidence:** record the command, adapter, versions and anything not exercised. Never claim a check ran when it did not.

Complete when every operation has an explicit request and response contract, runtime validation matches that contract, unknown fields and bounds are enforced, responses are allowlisted, OpenAPI is generated and diffed, and negative-path HTTP tests pass.

## Related first-party skills

Load only what the task needs.

| Skill | Load when | Boundary |
|---|---|---|
| `nestjs` | The installed stack, adapter or child selection is unclear | Family discovery and routing. |
| `nestjs-security` | The route needs authentication, authorization or a tenant check | This skill shapes the request; security decides access. |
| `nestjs-persistence` | The handler needs a query, relation or transaction | This skill calls the service, not the ORM. |
| `nestjs-architecture` | DTO/service placement or module boundaries are the issue | This skill stays at the HTTP boundary. |
| `nestjs-testing` | The HTTP/E2E harness or module override is missing | This skill names the cases. |
| `api-design-rest` | Resource model, status policy, pagination style or error schema is open | This skill implements the contract. |
| `api-design-versioning` | Breaking-change policy or deprecation timeline is unresolved | This skill adds the Nest version mechanism. |
| `backend-http-api` | Status, header, CORS, cookie, compression or idempotency mechanics dominate | This skill maps them to Nest decorators and options. |
| `backend-validation` | Schema strictness, coercion, limits or output allowlists need deeper review | This skill applies them in Nest. |
| `typescript` | DTO typing, unions, strict null or decorator metadata is the problem | This skill owns runtime DTO shape. |
| `authentication-authorization` | The policy model for a protected resource is being designed | This skill exposes the route. |
| `observability-logging` (planned) | Request IDs, log fields or redaction are missing | This skill names the HTTP fields. |

## External recommendations

None for this capability. The official NestJS controllers, validation, serialization, OpenAPI and versioning documentation is sufficient. If the `nestjs` family skill selects the optional `nestjs-community` recommendation, verify the per-skill license at use time and do not bundle or copy its content; this skill does not require it.

## Sources

- NestJS, *Controllers*, *Pipes*, *Validation*, *Serialization*, *OpenAPI introduction*, *OpenAPI CLI plugin*, *Versioning*, *File upload and streaming* — https://docs.nestjs.com/ — accessed 2026-12-07.
- NestJS v11 documentation archive — https://docs.nestjs.com/v11 — accessed 2026-12-07; use it when the installed major is 11 or earlier.
- `class-validator` and `class-transformer` repositories — https://github.com/typestack/class-validator, https://github.com/typestack/class-transformer — accessed 2026-12-07.
- `@nestjs/swagger` repository and release notes — https://github.com/nestjs/swagger — accessed 2026-12-07.
- OWASP, *API Security Top 10*, 2023 edition; *Mass Assignment Cheat Sheet* — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023; RFC 9110, *HTTP Semantics*, June 2022 — accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [DTOs and pipes](references/dto-and-pipes.md) | Choosing a validator, designing create/update/query DTOs, coercion, arrays, files and bounds |
| [Serialization and OpenAPI](references/serialization-openapi.md) | Mapping responses, excluding fields, handling dates and BigInt, generating and diffing the document |
| [Failure modes](references/failure-modes.md) | Diagnosing validation bypass, leakage, route conflicts, adapter differences and contract drift |
| [Sources and version notes](references/sources.md) | Confirming a NestJS, validator or Swagger behaviour for the installed major, with dates |
