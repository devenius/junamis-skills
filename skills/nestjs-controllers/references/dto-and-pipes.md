# DTOs, validation pipes and input bounds in NestJS

## When to load this reference

Load when you must choose or change the validation stack, design request DTOs for create/update/patch/query/params, set unknown-field policy, coerce string inputs, or add pipes and bounds before a handler runs. It applies to HTTP controllers and to gateways or microservice handlers that reuse the same DTOs.

## 1. Validator decision

| Signal | Use | Why |
|---|---|---|
| `class-validator` + global `ValidationPipe` | Decorated DTO classes | Keeps mapped types, the Swagger plugin and existing tests working. |
| Zod, Valibot or ArkType; Standard Schema pipe available | Schema + inferred type via `@Body({ schema })` | One source of truth; the schema output reaches the handler. |
| Project uses a custom pipe | Extend that pipe | Parallel validators diverge on unknown fields and error shape. |
| No runtime validation | Add one before the next public write | Interfaces and type aliases never validate at runtime. |
| Queue or WebSocket also consumes the payload | Share the schema; bind the transport pipe | An HTTP-only validator does not protect another transport. |

Both built-in pipes can coexist: `ValidationPipe` acts on class parameters, the Standard Schema pipe only on parameters that declare a schema. A project can migrate route by route.

## 2. DTO layering

| Operation | Shape | Required fields | Notes |
|---|---|---|---|
| Create | `CreateOrderDto` | All business-required fields | Server derives id, owner, tenant, status, timestamps. |
| Replace (`PUT`) | `ReplaceOrderDto` | All replaceable fields | Decide and document whether omitted fields clear. |
| Patch | `UpdateOrderDto` | At least one field | Reject unknown keys; distinguish `null` from absent. |
| Query/list | `ListOrdersQuery` | Defaults for page/limit | Reject unknown filters or ignore only documented ones. |
| Route params | `OrderParams` | `id` with format/range | Parse and validate before the service. |
| Response | `OrderResponseDto` | Every exposed field | Never reuse the entity or the create DTO. |

Import mapped types from `@nestjs/swagger` when Swagger metadata must follow, or from `@nestjs/mapped-types` when it must not; mixing the two creates missing or duplicated properties.

Nested objects need `@ValidateNested({ each: true })` plus `@Type(() => ItemDto)`, or `z.array(itemSchema)`. A bare `items: ItemDto[]` validates nothing about the elements. Discriminated unions need an explicit literal discriminant per variant; verify the transformer handles the installed version with a failing payload.

## 3. Global registration

```ts
// class-validator stack
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: { enableImplicitConversion: false },
  stopAtFirstError: false,
}));
```

```ts
// Standard Schema stack
app.useGlobalPipes(new StandardSchemaValidationPipe({
  transform: true,
  exceptionFactory: (issues) => new UnprocessableEntityException({
    code: 'VALIDATION_FAILED',
    errors: issues.map((issue) => ({
      path: issue.path?.map((p) => typeof p === 'object' ? p.key : p).join('.'),
      message: issue.message,
    })),
  }),
}));
```

Register with `APP_PIPE` in a module when the pipe needs dependencies or when test modules must share the exact configuration. Keep one registration path; a global pipe plus a controller-level pipe with different options is policy drift.

`ValidationPipe` options that matter most:

| Option | Effect | Risk |
|---|---|---|
| `whitelist` | Strips properties without validation decorators | Silent data loss; a field added to the payload but not the DTO disappears. |
| `forbidNonWhitelisted` | Rejects instead of stripping | Client compatibility break if extension fields were tolerated. |
| `transform` | Returns a class instance and converts primitives | `""`, `"0"` and `"false"` can become surprising values. |
| `transformOptions.enableImplicitConversion` | Converts by declared type | Converts nested strings and arrays more aggressively than expected. |
| `skipMissingProperties` | Skips validators on absent fields | Turns required fields into optional ones; avoid globally. |
| `exceptionFactory` | Replaces the error body | Must preserve a stable code and field paths. |

## 4. Unknown-field policy

| Surface | Reject | Strip | When stripping is defensible |
|---|---|---|---|
| Public create/update | Preferred | Only inside a documented compatibility window | Never for a public write with security-relevant fields. |
| Internal service call | Preferred at receiver | Behind a versioned contract with compatibility tests | Producer and consumer deploy together; fields are additive. |
| Query object | Preferred, or ignore named vendor params | Strip after logging | Analytics parameters are documented. |
| Webhook payload | Versioned schema | Tolerate additive fields | The provider guarantees additive-only evolution and you test it. |

Class-validator: `whitelist: true` alone strips; add `forbidNonWhitelisted: true` to reject. Zod: `z.object()` strips, `z.strictObject()` rejects, `z.looseObject()` keeps. Valibot and ArkType have equivalent object modes; check the installed library version rather than assuming a default.

## 5. Coercion matrix

Query, path, header and form values are strings. JSON already has types. Parse by field semantics, never by truthiness.

| Input | Naive result | Required handling |
|---|---|---|
| `"false"` | Truthy string | Parse a boolean vocabulary; reject other spellings. |
| `"0"` | Truthy string | Parse as a number only in a numeric field. |
| `""` | `0`, `false` or absent | Decide per field: reject, empty string, or absent. |
| `null` | `0`, `""` or default | Make nullable and optional distinct. |
| `"1.0"` for an integer | Accepted or truncated | Require an integer token; reject fractions. |
| `" 42 "` | `NaN` or `42` | Trim before parsing where whitespace is not meaningful. |

`ParseIntPipe`, `ParseBoolPipe`, `ParseUUIDPipe`, `ParseEnumPipe` and `ParseArrayPipe` make coercion visible at the parameter. Use them for single values; use a DTO/schema when several fields must be validated together.

```ts
@Get(':id')
findOne(
  @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  @Query('include', new ParseArrayPipe({ items: String, separator: ',' }))
  include?: string[],
) {
  return this.orders.findOne(id, include);
}
```

## 6. Bounds

| Input | Starting bound | Enforcement |
|---|---|---|
| Page size | 1–100 | DTO `@Max(100)` or schema `.max(100)`; clamp only if the contract says so. |
| Array query items | 1–100 | `ParseArrayPipe` plus a count check. |
| String fields | Field-specific; 1 KB–64 KB | `@MaxLength` / `.max()`; do not use byte length for grapheme limits. |
| Numeric IDs | Positive safe integer or UUID | `ParseIntPipe`/`ParseUUIDPipe`; reject fractional and exponential forms. |
| Nested depth | 10–20 levels | Body parser and schema depth caps; an application check after `JSON.parse` is too late. |
| Upload size | Product-specific | Interceptor `limits.fileSize` plus `MaxFileSizeValidator`. |

## 7. Custom pipe and non-HTTP transports

```ts
@Injectable()
export class TrimmedStringPipe implements PipeTransform<string, string> {
  transform(value: unknown, metadata: ArgumentMetadata): string {
    if (typeof value !== 'string') {
      throw new BadRequestException({ code: 'INVALID_TYPE', field: metadata.data });
    }
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 256) {
      throw new BadRequestException({ code: 'INVALID_LENGTH', field: metadata.data });
    }
    return trimmed;
  }
}
```

A pipe runs after guards and before the handler. It cannot authorize, cannot load a record, and must not perform I/O. For WebSocket and microservice handlers bind the same DTO with `@MessageBody()`/`@Payload()` and an `exceptionFactory` returning `WsException` or `RpcException`; an `HttpException` there is reported as an internal error.

## 8. Anti-patterns

- `@Body() body: any` passed straight to a service.
- A DTO typed as `interface` with decorators that TypeScript erases.
- `@IsOptional()` for a field that may be absent but must not be `null`.
- `PartialType()` on a patch without a rule that at least one field is present.
- `@Res()` in a handler that also returns a value, causing a double response or hang.
- A global `whitelist` with no test proving a privileged field is rejected.
- A `limit` validated as a number but never bounded.

## Sources

- NestJS, *Validation* and *Pipes* — https://docs.nestjs.com/application/validation, https://docs.nestjs.com/pipes — accessed 2026-12-07.
- NestJS, *Controllers* (`@Body({ schema })`, query parsing) — https://docs.nestjs.com/controllers — accessed 2026-12-07.
- NestJS, *File upload and streaming* (interceptor limits, `ParseFilePipe`) — https://docs.nestjs.com/http/file-upload — accessed 2026-12-07.
- `class-validator` — https://github.com/typestack/class-validator; Standard Schema — https://standardschema.dev/ — accessed 2026-12-07.
- OWASP, *Mass Assignment Cheat Sheet*; *API Security Top 10*, 2023 edition — accessed 2026-12-07.
