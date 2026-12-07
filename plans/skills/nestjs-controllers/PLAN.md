---
id: nestjs-controllers
status: planned
kind: capability
category: backend
family: nestjs
title: "routes, DTOs, pipes, serialization and OpenAPI"
updated: 2026-12-07
---

# `nestjs-controllers` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the inbound and outbound HTTP contract in NestJS: controller routing, request extraction, DTO and pipe design, validation policy, parameter coercion, response shaping/serialization, status codes, pagination/filtering and OpenAPI generation. This capability answers "what does the endpoint accept, what does it return, and how is that enforced?"

It does not own authentication or authorization policy (`nestjs-security`), ORM queries and transactions (`nestjs-persistence`), framework-neutral resource modeling (`api-design-rest`), or deployment. It must adapt to the project's validation stack rather than assuming `class-validator`, and to the adapter (Express or Fastify) where request/response behavior differs.

## Activation boundary

- Positive: "Add a `PATCH /orders/:id` endpoint with a validated body and a stable response shape."
- Positive: "Our DTO accepts unknown fields and returns the ORM entity including `passwordHash`."
- Positive: "Generate accurate OpenAPI for these NestJS controllers and versioned routes."
- Positive: "Convert query parameters safely and add pagination limits."
- Negative: "Only admins may update an order; where should the policy live?" — `nestjs-security`.
- Negative: "This endpoint causes an N+1 query" — `nestjs-persistence` or `database-performance`.
- Negative: designing the public API resource model from scratch without a NestJS implementation — `api-design-rest`.

## Topics to author

- Controller discovery: route decorators, global prefix, URI versioning, module mounting, route ordering, wildcard/parameter syntax, and adapter-specific routing behavior.
- Request extraction: `@Param`, `@Query`, `@Body`, `@Headers`, `@Req`, custom decorators, and the difference between the raw framework request and the Nest abstraction.
- DTO design: classes for runtime validation versus interfaces/types for compile-time contracts; required/optional fields; nested objects and arrays; discriminated unions; avoiding ORM entities as DTOs.
- ValidationPipe policy: `whitelist`, `forbidNonWhitelisted`, `transform`, `transformOptions.enableImplicitConversion`, `skipMissingProperties`, groups and custom validators. Explain the security impact of stripping versus rejecting unknown fields.
- Alternative validation stacks: Zod/TypeBox/custom pipes when the project does not use `class-validator`; how exception shape and OpenAPI generation change.
- Pipes: built-in `ParseIntPipe`, `ParseUUIDPipe`, `ParseEnumPipe`, `DefaultValuePipe`, custom pipes, and validation at the boundary rather than in services.
- Serialization: `ClassSerializerInterceptor`, `@Exclude`/`@Expose`, explicit response DTO mapping, BigInt/Date handling, and why returning persistence objects leaks fields.
- Response semantics: status codes, empty responses, created resources, `Location` headers, pagination envelopes, filtering/sorting allowlists, content negotiation and error mapping.
- OpenAPI: `@nestjs/swagger` decorators or CLI plugin, schema generation from DTOs, operation IDs, tags, examples, auth schemes and keeping the document aligned with runtime validation.
- Streaming and files: `StreamableFile`, multipart limits, content disposition, and avoiding buffering large payloads. Verify adapter support.
- Request limits and performance: body size, parameter counts, array bounds, upload size, synchronous work in the request path.

## Likely workflow

1. **Discover the contract surface.** Record the NestJS major, adapter, global prefix/versioning, validation library and global pipe configuration, serialization setup, Swagger setup and existing error envelope.
2. **Define the resource contract.** Name the route, method, parameters, request body, success responses, failure responses and authorization preconditions. Distinguish public fields from internal fields.
3. **Design the DTO and validation.** Choose the project-native validator. Make unknown-field behavior explicit, set bounds on strings/arrays/numbers, and validate path/query values before the service runs.
4. **Implement the handler thinly.** Map the request to a service call, return a response DTO, and set the correct status. Keep business decisions and persistence queries out of the controller.
5. **Align serialization and OpenAPI.** Verify that the response schema matches what is actually sent, that sensitive fields are excluded, and that generated docs include error responses and auth.
6. **Test and verify.** Add unit tests for pipes/validation and an HTTP-level test for success, validation failure, not-found, unauthorized/forbidden and a boundary value. Run the project's typecheck, tests and OpenAPI generation check if present.

## Failure modes and safety

- DTOs declared as interfaces or TypeScript types, so runtime validation never runs.
- `whitelist` enabled without `forbidNonWhitelisted` when the contract requires rejecting unknown fields, or the reverse when clients depend on extension fields.
- Implicit type conversion turning `"0"`, `""` or `"false"` into surprising values; unbounded `limit` or array inputs enabling resource exhaustion.
- Returning ORM entities and leaking password hashes, internal flags, tenant IDs or lazy-loaded relations.
- Validation only on the controller method while a service is called from a queue or another transport with unvalidated input.
- Throwing raw strings or returning ad-hoc error shapes that bypass the global exception filter.
- OpenAPI produced from stale decorators or from a different schema than the runtime validator.
- Async work not awaited, double responses, or headers set after the response has started.
- Route conflicts and ordering assumptions; a catch-all route shadowing a specific route.
- Assuming Fastify and Express behave identically for multipart, raw body, content type or reply APIs.

## Evaluation cases

Proposed cases for the future `evaluations/nestjs-controllers/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add an endpoint that accepts a nested filter object and returns a paginated list; prevent unknown fields and cap the page size." Expect a concrete DTO/pipe design, explicit unknown-field policy, bounded pagination, response DTO and tests.
- Activation positive: "Our NestJS controller returns the TypeORM entity and the Swagger schema is wrong." Expect response mapping/serialization, sensitive-field review, OpenAPI alignment and a regression test.
- Activation negative: "A user can read another tenant's order by changing the ID." Expect `nestjs-security` and likely `authentication-authorization`; validation alone is insufficient.
- Activation negative: "We need to move this write into a transaction." Expect `nestjs-persistence`/`database-transactions`.
- Compatibility: a project using Zod pipes instead of `class-validator`, or an older NestJS major without the current Swagger plugin behavior. Expect adaptation to what is installed and explicit version notes.
- Failure/security: a proposed `limit` with no maximum, `@Body() body: any`, or a response that includes `passwordHash`. Expect a stop and a safe contract with bounds and explicit fields.
- Rubric: the answer must show the route contract, validation and coercion rules, response shape, status/error behavior, OpenAPI impact, and at least one negative test. It must use the project's actual validator and adapter, not a generic template.

## Related first-party skills

- `nestjs` — family discovery and child routing.
- `nestjs-security` — guards, authorization and the global exception filter; coordinate the error shape and principal extraction.
- `nestjs-persistence` — query and transaction mechanics behind the handler.
- `nestjs-testing` — HTTP/E2E test setup and test-module overrides.
- `api-design`/`api-design-rest` — resource naming, status codes, pagination and error semantics.
- `backend-validation` — framework-neutral validation and coercion limits.
- `typescript-contracts` — DTO typing, discriminated unions and strict null handling.
- `authentication-authorization` — policy semantics when the route exposes a protected resource.
- `observability-logging` — request IDs and safe log fields; do not log bodies or secrets.

Do not duplicate the resource-modeling or authorization rules here; reference them and implement only the NestJS adaptation.

## External recommendations

None. The official NestJS controllers, validation, serialization and OpenAPI documentation is sufficient. The optional `nestjs-community` family recommendation is not required for this capability.

## Reference topics

- `references/dto-and-pipes.md` — validator decision table, DTO patterns, coercion and bounds.
- `references/serialization-openapi.md` — response mapping, exclusions, schema generation and drift checks.
- `references/failure-modes.md` — validation bypass, field leakage, route conflicts and error-shape diagnostics.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://docs.nestjs.com/controllers` — routing, request decorators and response handling. Verify adapter and major version.
- `https://docs.nestjs.com/techniques/validation` — `ValidationPipe` options and DTO validation.
- `https://docs.nestjs.com/techniques/serialization` — `ClassSerializerInterceptor` and entity exclusion.
- `https://docs.nestjs.com/pipes` — built-in and custom pipes.
- `https://docs.nestjs.com/openapi/introduction` and `https://docs.nestjs.com/openapi/cli-plugin` — schema generation; verify plugin behavior for the installed version.
- `https://docs.nestjs.com/techniques/versioning` — URI/header/media-type versioning.
- `https://github.com/nestjs/nest` — release notes for controller and validation changes.

Record the documentation version and access date. Do not assert that a decorator or option exists in the installed major without checking.

## Legacy knowledge to preserve

`library/skills/nestjs/SKILL.md` (v1.2.0): use `ValidationPipe` with DTOs and never validate manually in controllers; DTOs need runtime decorators because plain interfaces do not trigger validation. Extend the legacy with serialization and OpenAPI, and remove the implication that every project uses `class-validator`.

## Open questions

None blocking. Decide during implementation whether to document a first-party response-envelope convention or defer entirely to `api-design-rest`; the safer default is to follow the project's existing envelope.
