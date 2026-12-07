# NestJS controller failure modes and recovery

## When to load this reference

Load when a NestJS endpoint behaves differently from its contract: validation does not run, a field leaks, a route resolves to the wrong handler, OpenAPI disagrees with the response, or the behaviour changes between Express, Fastify and the Node adapter. Start from the observed symptom, collect the evidence listed, then apply the smallest fix.

## 1. Triage order

1. Confirm the exact route, method, version and adapter that served the request. A proxy rewrite can hide a route conflict.
2. Capture the request body, query, status, headers and response byte-for-byte. Do not trust a client-side log.
3. Identify whether the fault is routing, validation, mapping/serialization, status/header, or the error layer.
4. Reproduce with a failing HTTP test before changing code. A fix without a failing test is unverified.
5. Re-run the negative case after the fix; confirm the field is not persisted as well as not returned.

## 2. Diagnostic table

| Symptom | Evidence to collect | Likely cause | Recovery |
|---|---|---|---|
| Invalid body reaches the service | DTO declaration, compiled JS, pipe registration | DTO is an interface/type, type-only import, or no global pipe | Use a class or schema, import the DTO as a value, register one pipe; add a rejection test. |
| Unknown field is accepted | Payload with `role`, `tenantId`, `isAdmin`; validation options | `whitelist` off, only stripping, or `z.looseObject()` | Set `forbidNonWhitelisted`/`z.strictObject()`; derive privileged fields server-side. |
| Unknown field is rejected after upgrade | Client payload and previously deployed contract | `forbidNonWhitelisted` enabled without compatibility review | Decide whether to keep rejection or allow additive fields; version the change if clients depend on it. |
| `"false"` becomes true or `""` becomes `0` | Raw query string, DTO types, transform options | Implicit conversion plus truthiness | Explicit `ParseBoolPipe`/schema boolean; disable implicit conversion for that field; test the matrix. |
| Response contains `passwordHash` or an internal ID | Raw response, serializer registration, handler return type | Returning an ORM entity; per-route exclusion; plain object not transformed | Response DTO or schema allowlist; global serializer; recursive leakage test. |
| `/users/me` hits `findOne('me')` | Route table, declaration order, version | Parameter route declared before static route; order-sensitive adapter | Move static routes first; Nest 12 conflict policy; add a routing test. |
| A wildcard shadows everything | Route pattern, global prefix | Catch-all declared early or prefix missing | Narrow the wildcard, order it last, document the intended fallback. |
| Request hangs after the handler returns | Handler uses `@Res()` and also returns a value | Library-specific mode disables standard response handling | Use `passthrough: true` and return, or send the response yourself—not both. |
| Headers set after the response started | Server log, `ERR_HTTP_HEADERS_SENT` | Async work not awaited; interceptor writes after send | Await before responding; move header logic before the handler or into `@Header()`. |
| `204` carries a JSON body | Raw bytes and `Content-Length` | Handler returns a value with `@HttpCode(204)` | Return `void`; assert an empty body, not only the status. |
| Upload buffers a huge file | Multer options, memory profile | No `limits.fileSize`; memory storage | Set interceptor limits; stream to disk or object storage; validate type after size. |
| Multipart works on Express, fails on Fastify | Adapter and import path | Wrong platform import, different defaults/options | Import from the matching `@nestjs/platform-*`; verify multipart and limits support. |
| Swagger shows fields the API never returns | Generated document, handler return type | `@Api*Response` points at an entity; no response DTO | Point at the response DTO; generate and diff in CI. |
| Swagger paths lack `/v1` | Document generation order | `createDocument()` called before `enableVersioning()` | Use a document factory or enable versioning first. |
| Validation returns `500` | Exception filter, pipe `exceptionFactory` | Custom filter swallows `BadRequestException`; pipe throws a plain `Error` | Preserve the HTTP status; map validation errors to the problem envelope. |
| Error body differs between framework `404` and handler `404` | Body of an unknown route vs a thrown `NotFoundException` | Framework default body bypasses the application filter | Register a global filter; test an unknown path and a thrown not-found. |
| Versioned client gets the wrong handler | Request path/header, controller metadata, registration order | Neutral route registered before versioned route; wrong extractor | Order neutral routes last; test each version explicitly. |

## 3. Validation bypass checklist

A request can bypass the controller's pipe without any code change:

- The service is called from a queue consumer, cron job, CLI or another transport with the same payload type.
- A controller method uses `@Body()` but the global pipe is registered only in the E2E test module.
- A custom decorator returns an object the pipe does not validate; `validateCustomDecorators` defaults to false for the Standard Schema pipe.
- A generic array parameter (`CreateUserDto[]`) is not validated element by element.
- `@IsOptional()` accepts `null`, which then reaches the database.
- A `PartialType()` patch accepts `{}` and performs no update.
- A `@Res()` handler parses the body manually after the global pipe was bypassed.

Evidence: grep every entry point that accepts the payload; send the same invalid payload to each. The fix is to validate at the receiving boundary, not only on HTTP.

## 4. Leakage checklist

Run on both success and error responses:

1. Recursively list keys; compare against the response DTO/schema.
2. Search values for password/hash prefixes, bearer tokens, internal hostnames and SQL fragments.
3. Check nested relations, arrays and error `details`/`cause` objects.
4. Check a second role's response; field-level authorization may differ.
5. Check the OpenAPI schema for the same fields; a correct response with a wrong document still misleads clients.

A `@Exclude()` that works on one route is not a contract. Prefer an explicit mapper or a global serializer plus a test that scans raw JSON.

## 5. OpenAPI drift evidence

| Check | Command or method | Pass condition |
|---|---|---|
| Document parses | Project OpenAPI lint/generation command | No error, no unresolved `$ref`. |
| Operations match routes | Compare `paths` with the Nest route table | Every mounted route is documented or explicitly excluded. |
| Response matches DTO | HTTP test validates body against the operation schema | No additional or missing required properties. |
| Error responses exist | Inspect `400`, `401`, `403`, `404`, `409` entries | Shared problem schema and stable codes. |
| Breaking change classified | Diff against the released document | Removed field/operation or narrowed enum is versioned or rejected. |

## 6. Reporting a blocked fix

State the route and adapter, the observed and expected behaviour, the failing payload, the check that reproduced it, and what could not be verified (for example, a proxy limit or a client that cannot be changed). Do not mark a controller fixed while the contract test is missing or while the leak is only hidden in one handler.

## Sources

- NestJS, *Controllers* (route conflicts, status, headers, `@Res`) — https://docs.nestjs.com/controllers — accessed 2026-12-07.
- NestJS, *Validation*, *Serialization*, *Exception filters* — https://docs.nestjs.com/application/validation, https://docs.nestjs.com/application/serialization, https://docs.nestjs.com/exception-filters — accessed 2026-12-07.
- NestJS, *File upload and streaming* (limits, adapter differences) — https://docs.nestjs.com/http/file-upload — accessed 2026-12-07.
- NestJS, *OpenAPI introduction* (document factory and versioning order) — https://docs.nestjs.com/openapi/introduction — accessed 2026-12-07.
- OWASP, *API Security Top 10*, 2023 edition; *Mass Assignment Cheat Sheet* — accessed 2026-12-07.
