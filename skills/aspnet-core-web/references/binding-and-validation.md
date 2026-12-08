# Binding and validation

## How the source is chosen

Minimal APIs infer the source from the parameter type and attributes:

| Parameter | Default source |
|---|---|
| Simple types (`int`, `string`, `Guid`, `DateTime`, enums) | Route value if the name matches, otherwise query |
| Complex types | Body (JSON) |
| `IFormFile`/`IFormFileCollection`, `[FromForm]` | Form |
| `HttpContext`, `HttpRequest`, `HttpResponse`, `ClaimsPrincipal`, `CancellationToken` | Special |
| Registered services | DI |
| `[FromHeader]`, `[FromQuery]`, `[FromRoute]`, `[FromBody]`, `[AsParameters]` | Explicit override |

MVC controllers with `[ApiController]` infer `[FromBody]` for complex types and `[FromRoute]`/`[FromQuery]` for simple ones; `[FromForm]`, `[FromHeader]` and `[FromServices]` are explicit. Without `[ApiController]`, value providers and model binding rules apply and complex types are assembled property by property.

A mismatch between the client's media type and the inferred source yields `415 Unsupported Media Type` or a `400` with an unhelpful message. Fix the source explicitly and test with the real content type.

## Common binding defects

- Missing `[FromBody]` while sending JSON to a controller, or sending form data to a parameter inferred as body.
- A route parameter name that does not match the template, so the value arrives as default.
- Collections bound from a single comma-separated value; confirm the expected wire format.
- `[AsParameters]` used with a record whose properties are not bindable.
- Empty body with a non-nullable parameter.
- JSON options differ between minimal APIs and MVC (naming policy, enum handling, converters).
- Over-posting: a DTO that includes server-owned fields (`Id`, `OwnerId`, `IsAdmin`) is bound from the client.

## Validation

- Data annotations (`[Required]`, `[StringLength]`, `[Range]`, `[RegularExpression]`) run during model binding; `IValidatableObject` adds cross-field rules.
- `[ApiController]` returns an automatic `400 ValidationProblemDetails` when `ModelState` is invalid. Customise `ApiBehaviorOptions.InvalidModelStateResponseFactory` to match the documented contract.
- Minimal APIs do not validate automatically. Add an endpoint filter, call `ValidationProblem` explicitly, or integrate FluentValidation deliberately.
- FluentValidation can replace or complement annotations; register the validator and choose who invokes it.
- Treat client-side validation as UX only; the server validates again.

```csharp
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.InvalidModelStateResponseFactory = context =>
    {
        var errors = context.ModelState
            .Where(entry => entry.Value?.Errors.Count > 0)
            .ToDictionary(
                entry => entry.Key,
                entry => entry.Value!.Errors.Select(error => error.ErrorMessage).ToArray());
        return new BadRequestObjectResult(new ValidationProblemDetails(errors));
    };
});
```

## Error shape

Keep one contract across endpoint styles:

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
  "title": "One or more validation errors occurred.",
  "status": 400,
  "errors": { "email": ["The email field is not a valid e-mail address."] }
}
```

Rules: stable field names, no exception text or stack traces outside development, a correlation/trace id for support, and the same shape for automatic and hand-written errors. Document it in OpenAPI and assert it in a test.

## Content negotiation

- `Produces`/`Consumes` metadata (`[Produces("application/json")]`, `.Produces<T>()`, `.Accepts<T>()`) describes and constrains media types.
- The default JSON formatter follows `JsonOptions`/`HttpJsonOptions`; XML requires `AddXmlSerializerFormatters`.
- Return the actual content type; a `string` result is `text/plain` unless wrapped as `Results.Json` or an object.
- `Accept` handling must not turn a supported request into an unhandled 406 without a documented contract.

## Test matrix

For each changed endpoint: valid payload, invalid payload, missing required field, wrong content type, missing route value, unsupported `Accept`, unauthorized and forbidden. Assert status, content type and the relevant body fields.
