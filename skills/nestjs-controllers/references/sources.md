# Sources and version notes for NestJS controllers

## When to load this reference

Load before stating that a NestJS decorator, pipe option, serializer, Swagger feature or versioning mode exists in the installed project, and when recording review evidence for a contract change. It maps common claims to official pages and gives the discovery commands that replace memory.

## 1. Version discovery

Run these in the project, not in a sample repository:

```bash
node -p "require('@nestjs/core/package.json').version"
node -p "require('@nestjs/common/package.json').version"
node -p "require('@nestjs/platform-express/package.json').version" 2>/dev/null || \
node -p "require('@nestjs/platform-fastify/package.json').version" 2>/dev/null || \
node -p "require('@nestjs/platform-node/package.json').version"
node -p "require('@nestjs/swagger/package.json').version" 2>/dev/null || echo "swagger not installed"
node -p "require('class-validator/package.json').version" 2>/dev/null || echo "class-validator not installed"
node -p "require('zod/package.json').version" 2>/dev/null || echo "zod not installed"
```

Also read `nest-cli.json` (Swagger plugin options), `main.ts` (prefix, versioning, global pipes/interceptors) and the module providers (`APP_PIPE`, `APP_INTERCEPTOR`, `APP_FILTER`). Record the adapter; most HTTP-edge differences follow from it.

## 2. Version gates

| Claim | Applies to | Evidence | Fallback |
|---|---|---|---|
| `routeConflictPolicy` and `routeResolutionStrategy` bootstrap options | Nest 12 | Constructor options in `NestFactory.create`; installed major | Order routes statically; add a routing test |
| `StandardSchemaValidationPipe` and `@Body({ schema })` | Nest 12 `@nestjs/common` | Import resolves; installed major | `ValidationPipe` classes or a custom pipe |
| `StandardSchemaSerializerInterceptor` | Nest 12 | Import resolves; installed major | `ClassSerializerInterceptor` + classes |
| `errorFormat: 'grouped'` and `maxErrorMessagesLength` | Current Nest 12 validation | `ValidationPipeOptions` type | Default error format; cap messages in a custom factory |
| Swagger plugin reads `@param` comments | `@nestjs/swagger` 12 | Plugin version and generated document | Explicit `@ApiQuery`/`@ApiParam` |
| Plugin derives properties from `class-validator` decorators | Swagger plugin with `classValidatorShim: true` (default) | Plugin config | Explicit `@ApiProperty` |
| Multipart part/nesting/array defaults | Nest 12.2–12.5 | Installed core minor; generated behaviour | Multer `limits` and a custom field-name check |
| `StreamableFile` on every adapter | Current Nest | Adapter import and a download test | `@Res()` with adapter-specific reply |
| URI/header/media-type versioning | Nest 8+ | `VersioningType` import | A custom extractor or path prefix |

Do not present a feature from the current documentation as available on an older major. The v11 archive at `https://docs.nestjs.com/v11` is the reference for 11 and earlier; for older majors, use the matching tag in the Nest repository release notes.

## 3. Claim-to-source map

| Claim | Official source | Caveat |
|---|---|---|
| Controllers must be registered in a module | NestJS, *Controllers* | A controller not in `controllers` is never mounted. |
| `POST` defaults to `201`; others default to `200` | NestJS, *Controllers* | `@HttpCode` overrides per handler. |
| `@Res()` disables standard response handling | NestJS, *Controllers* | Use `passthrough: true` to keep interceptors and decorators. |
| Routes register in declaration order on Express | NestJS, *Controllers* | Fastify and the Node adapter rank by specificity; Nest 12 can detect conflicts. |
| Query values arrive as strings | NestJS, *Controllers* | A type annotation alone does not convert without `transform` or a pipe. |
| `ValidationPipe` needs a class, not an interface | NestJS, *Validation* | Type-only imports are erased; generics emit no metadata. |
| `whitelist` strips; `forbidNonWhitelisted` rejects | NestJS, *Validation* | Both must be enabled to reject unknown fields. |
| `@IsOptional()` also skips `null` | NestJS, *Validation* | Use `@ValidateIf` when `null` must fail. |
| `ClassSerializerInterceptor` needs a class instance | NestJS, *Serialization* | `@SerializeOptions({ type })` converts plain objects. |
| `StreamableFile` is not serialized | NestJS, *Serialization* / *File upload* | It is sent as a stream; set type and disposition. |
| Swagger document can be generated lazily | NestJS, *OpenAPI introduction* | Eager generation before `enableVersioning()` misses the version prefix. |
| Swagger UI and JSON are public unless protected | NestJS, *OpenAPI introduction* | Guards do not run for those routes; use middleware or disable in production. |
| URI versioning inserts `v` before the path | NestJS, *Versioning* | `prefix` changes or removes it; neutral routes stay unversioned. |
| Multer does not limit file size by default | NestJS, *File upload* | `limits.fileSize` rejects during receipt; `MaxFileSizeValidator` runs after. |
| Fastify multipart uses different imports and defaults | NestJS, *File upload* | Verify the installed `@nestjs/platform-fastify` minor. |

## 4. Contract review evidence

Record this block in the change or review:

```text
Nest core / adapter / Node:
Validator + version / global registration:
Serializer / response mapping:
Swagger version / generation command:
Route and version tested:
Request cases: valid / unknown field / wrong type / over-limit
Response cases: success / validation / 404 / 401 / 403 / conflict
Leakage scan: keys checked, result
OpenAPI diff: pass / breaking / not run (reason)
Checks run: command, environment, date
Not verified:
```

Do not write "validated" without the command and the environment. A green unit test that calls the service directly does not prove controller validation, serialization or routing.

## 5. Review date and maintenance

- Record the access date for every official page cited in the skill.
- Re-check the version gates when `@nestjs/core`, the adapter, `@nestjs/swagger` or the validator major changes.
- Re-run the OpenAPI diff after any DTO, decorator, guard or versioning change.
- Remove advice that no longer applies to the oldest supported major rather than presenting two contradictory defaults.

## Sources

- NestJS documentation: *Controllers*, *Pipes*, *Validation*, *Serialization*, *OpenAPI introduction*, *OpenAPI CLI plugin*, *Versioning*, *File upload and streaming* — https://docs.nestjs.com/ — accessed 2026-12-07.
- NestJS v11 documentation archive — https://docs.nestjs.com/v11 — accessed 2026-12-07.
- NestJS repository and release notes — https://github.com/nestjs/nest/releases — accessed 2026-12-07.
- `@nestjs/swagger` repository — https://github.com/nestjs/swagger — accessed 2026-12-07.
- `class-validator` and `class-transformer` repositories — https://github.com/typestack/class-validator, https://github.com/typestack/class-transformer — accessed 2026-12-07.
- Standard Schema specification — https://standardschema.dev/ — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026 — https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
