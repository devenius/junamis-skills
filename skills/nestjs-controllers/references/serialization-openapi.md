# Serialization, response shape and OpenAPI in NestJS

## When to load this reference

Load when a handler returns a persistence object, when the Swagger document disagrees with runtime output, when sensitive fields appear in a response, or when you must define status, pagination, versioning and error shape for a NestJS endpoint. It assumes the request contract is already designed with `api-design-rest`.

## 1. Choose one response mechanism

| Mechanism | Use when | Cost |
|---|---|---|
| Explicit response DTO (`toResponse(entity)`) | Default for a small or mixed codebase | One mapper per resource; the allowlist is visible. |
| `ClassSerializerInterceptor` + `@Exclude`/`@Expose` | The project already uses class-transformer | Works only on class instances; plain objects need `@SerializeOptions({ type })`. |
| `StandardSchemaSerializerInterceptor` + schema | Zod/Valibot/ArkType is already the validator | A schema mismatch becomes `500`; test the producer. |
| `@Res()` and manual JSON | Almost never | Bypasses interceptors, `@HttpCode`, `@Header` and testability. |

Pick one per project, not per endpoint. Mixing an entity-returning route with a DTO-returning route makes leakage depend on reviewer memory.

## 2. Explicit mapper

```ts
export class OrderResponseDto {
  id!: string;
  status!: OrderStatus;
  totalCents!: number;
  createdAt!: string;
  items!: OrderItemResponseDto[];
}

export function toOrderResponse(order: Order): OrderResponseDto {
  return {
    id: order.id,
    status: order.status,
    totalCents: order.totalCents,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map(toOrderItemResponse),
  };
}
```

The mapper is an allowlist: a new database column does not appear until someone adds it. Convert dates to offset-aware ISO strings, money to integer minor units or a documented decimal string, and identifiers to strings. Decide `null` versus absent explicitly.

## 3. class-transformer exclusions

```ts
@UseInterceptors(ClassSerializerInterceptor)
@Get(':id')
@SerializeOptions({ type: UserResponse })
findOne(@Param('id', ParseUUIDPipe) id: string) {
  return this.users.findOne(id); // plain object is converted by `type`
}
```

```ts
export class UserResponse {
  @Expose() id!: string;
  @Expose() email!: string;
  @Exclude() passwordHash!: string;
  @Exclude() internalFlags!: string[];
}
```

- The handler must return an instance of the decorated class, or `@SerializeOptions({ type })` must name it.
- `@Exclude()` protects only paths that pass through the interceptor. A queue payload, a GraphQL resolver or `res.json()` still leaks.
- `excludeExtraneousValues: true` plus `@Expose()` on every field is the strictest class mode; without it, undeclared properties can pass through.
- Child objects need their own decorators; excluding a parent field does not sanitize a nested entity.
- Arrays are transformed element by element; `StreamableFile` is not serialized.
- Register globally with `new ClassSerializerInterceptor(app.get(Reflector))` or `APP_INTERCEPTOR`, or a new controller can forget it.

## 4. Schema serializer

```ts
export const orderResponseSchema = z.object({
  id: z.uuid(),
  status: z.enum(['pending', 'paid', 'shipped']),
  totalCents: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
});

@UseInterceptors(StandardSchemaSerializerInterceptor)
@Get(':id')
@SerializeOptions({ schema: orderResponseSchema })
findOne(@Param('id', ParseUUIDPipe) id: string) {
  return this.orders.findOne(id);
}
```

`z.object()` strips undeclared keys, so the schema is the allowlist. Apply the item schema to an array, not an array schema: the interceptor maps each element. A mismatch indicates a server bug and surfaces as `500`; log it and fix the producer rather than weakening the schema silently.

## 5. Values that commonly break

| Value | Problem | Contract-safe handling |
|---|---|---|
| `Date` | Serializer timezone/format differs by stack | Emit ISO 8601 with offset or `Z`; test the exact string. |
| `BigInt` | `JSON.stringify` throws | Convert to string in the response DTO. |
| Enum | Numeric enum leaks ordinals | Use string enums and document allowed values. |
| Lazy relation | Loads during serialization or appears as a proxy | Load explicitly; never serialize an unloaded relation. |
| Circular object | `500` or stack overflow | Map to a bounded response shape. |

## 6. Status, headers and collections

| Outcome | Nest mechanism | Check |
|---|---|---|
| Created | default `POST` `201`; `@Header('Location', url)` | `Location` resolves for the caller. |
| No content | `@HttpCode(204)` and return nothing | No body, no `Content-Length` mismatch. |
| Action with result | `@HttpCode(200)` and a response DTO | Not `201` unless a resource was created. |
| Async accepted | `@HttpCode(202)` and a status location | Do not imply completion. |
| Download | `StreamableFile` with `type`, `disposition`, `length` | No full buffering; abort handling tested. |
| Validation failure | exception filter / `exceptionFactory` | Stable code, field paths, no echo of secrets. |

Pagination: follow the project's existing envelope. If none exists, agree with `api-design-rest` on items plus an opaque next cursor (or total/page metadata) and return it from a response DTO. Cap `limit` in the DTO; do not trust a service default alone.

## 7. OpenAPI generation

```ts
const config = new DocumentBuilder()
  .setTitle('Orders API')
  .setVersion('1.0')
  .addBearerAuth()
  .build();

const documentFactory = () => SwaggerModule.createDocument(app, config, {
  operationIdFactory: (controller, method) => method,
});
SwaggerModule.setup('docs', app, documentFactory);
```

| Concern | Decorator or setting | Notes |
|---|---|---|
| Operation identity | `operationIdFactory` or `@ApiOperation({ operationId })` | Stable ids are required for generated clients. |
| Tags | `@ApiTags('orders')` or `autoTagControllers` | Group by resource, not by layer. |
| Request body | DTO class or `@Body({ schema })` | The schema must be the runtime validator's schema. |
| Parameters | Typed `@Param`/`@Query` plus `@ApiParam`/`@ApiQuery` when needed | The plugin can read comments in current `@nestjs/swagger`. |
| Responses | `@ApiOkResponse({ type: OrderResponseDto })`, `@ApiCreatedResponse`, `@ApiNoContentResponse` | Document the response DTO, never the entity. |
| Errors | `@ApiBadRequestResponse`, `@ApiUnauthorizedResponse`, `@ApiForbiddenResponse`, `@ApiNotFoundResponse`, `@ApiConflictResponse` | Include the shared problem schema. |
| Auth | `.addBearerAuth()` / `.addCookieAuth()` plus `@ApiBearerAuth()` | Match the guard actually used. |
| Version | Document the versioned path or header | Generate after `enableVersioning()`; a factory defers generation. |

CLI plugin: enable it in `nest-cli.json` (`plugins: ["@nestjs/swagger"]`) and verify its options for the installed major. It derives properties from types and `class-validator` decorators, but runtime validation still needs the decorators. Import mapped types from `@nestjs/swagger` in DTOs so the plugin sees them.

Exposing Swagger: `setup()` serves UI and JSON/YAML to anyone who can reach the app, and guards do not run for those routes. Register it only outside production, or put explicit middleware in front of all three paths.

## 8. Drift checks

1. Generate the document in CI (`createDocument` in a script, or the documented command).
2. Validate it with the project's OpenAPI linter and ensure no unresolved `$ref`.
3. Diff against the last released artifact. Fail on removed operations or fields, narrowed enums, new required request fields and changed status codes unless the versioning policy allows them.
4. Compare a real response to its schema in an HTTP test, not only the TypeScript type.
5. Generate examples from fixtures; hand-written examples rot.

## 9. Failure signatures

| Symptom | Likely cause | Fix |
|---|---|---|
| Swagger shows every entity column | `@ApiProperty` on the entity or missing response type | Point `@Api*Response` at the response DTO. |
| Document lacks `/v1` | `createDocument()` called eagerly before `enableVersioning()` | Use a document factory or enable versioning first. |
| Sensitive field appears only on one route | Per-route exclusion instead of a global mechanism | Global interceptor or explicit mapper on every route. |
| `BigInt` serialization error | Entity field passed through | Convert to string in the DTO. |
| `204` response has a body | Handler returns a value | Return `void` and assert the raw body is empty. |

## Sources

- NestJS, *Serialization* — https://docs.nestjs.com/application/serialization — accessed 2026-12-07.
- NestJS, *OpenAPI introduction* and *CLI plugin* — https://docs.nestjs.com/openapi/introduction, https://docs.nestjs.com/openapi/cli-plugin — accessed 2026-12-07.
- NestJS, *Controllers* and *File upload and streaming* — https://docs.nestjs.com/controllers, https://docs.nestjs.com/http/file-upload — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026 — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023; OWASP *API Security Top 10*, 2023 — accessed 2026-12-07.
