# OpenAPI and implementation compatibility

## When to load this reference

Load when authoring, reviewing or generating an OpenAPI description, when the document and the service may have drifted, or when a REST change must be checked against the published contract. Compatibility policy and retirement live in `api-design-versioning`; this reference covers the OpenAPI artifact and the drift check.

## 1. Know the dialect

| Document version | Schema dialect | Practical consequence |
|---|---|---|
| OpenAPI 3.2.x | JSON Schema 2020-12 | Use `type` arrays or oneOf for nullability; `$ref` siblings are meaningful |
| OpenAPI 3.1.x | JSON Schema 2020-12 | Same schema rules; 3.2 adds newer operation and media-type features |
| OpenAPI 3.0.x | Modified subset of JSON Schema Draft 4 | `nullable: true`, no `type` arrays, `$ref` siblings ignored |
| OpenAPI 2.0 | Swagger schema subset | Different parameter and body model; do not mix examples |

Record the exact version in `openapi` and the toolchain version. A 3.1 example pasted into a 3.0 document may validate in one linter and fail in another.

## 2. Structure the document

| Part | Contract decision |
|---|---|
| `info` | Title, API version and description; the version is not the OpenAPI version |
| `servers` | Base URLs per environment; do not bury a version prefix in prose |
| `paths` | Resource paths and operations; each operation has a unique `operationId` |
| `parameters` | Reusable path, query and header parameters with schemas and bounds |
| `requestBody` | Content type, schema, required fields and examples |
| `responses` | Success and every problem response, including `application/problem+json` |
| `components.schemas` | Reusable request and response models; no anonymous duplicate shapes |
| `security` / `securitySchemes` | The actual auth scheme; do not document an unused alternative |
| `deprecated` | Mark operations and fields before removal; add `Deprecation`/`Sunset` headers |

Path rules: each template expression has a matching path parameter; concrete paths win over templated ones; do not define two templates that differ only by parameter name. Parameter rules: mark required path parameters, bound numeric and string lengths, and define enum values.

## 3. Model schemas for consumers

- Use `required` for fields always present and document optional fields explicitly.
- Define `additionalProperties` deliberately. `false` is strict but breaks additive evolution; an open object accepts fields the consumer may not expect.
- Use `readOnly` for server-generated fields and `writeOnly` for secrets such as passwords.
- Put formats on dates, date-times, emails and URIs, and validate them.
- Avoid `oneOf` ambiguity when a discriminator would make the payload decidable.
- Reuse a shared problem schema plus per-type extensions instead of copying an error shape per endpoint.
- Include realistic examples; validate examples against the schema in CI.

## 4. Choose the source of truth

| Approach | Strength | Risk |
|---|---|---|
| Design-first | Contract reviewed before code; clients can mock early | Drift if generation is optional |
| Code-first generation | Document always reflects annotations | The contract becomes whatever the code does; design review comes late |
| Hand-maintained | Full control of wording and examples | Drift and stale paths |
| Hybrid with a diff gate | Practical for existing services | Needs a reliable comparison and an owner |

Whichever is chosen, one artifact is authoritative and CI either generates both sides or fails on a diff. A document that is generated and never compared is documentation, not a contract.

## 5. Keep the service aligned

Checks that catch drift:

1. **Parse and lint** the document with the repository's configured rules; fail on unresolved `$ref`, duplicate `operationId`, missing path parameters and invalid examples.
2. **Validate the running service** against the schema for each operation, or validate recorded responses from integration tests.
3. **Compare generated types or clients** in CI; a changed schema must produce a reviewed diff, not a silent publish.
4. **Exercise the error matrix** against the service: the documented problem types and statuses must be the ones emitted.
5. **Check method and header behavior** with an HTTP client: `Allow`, `Location`, `ETag`, `Vary`, `Retry-After` and pagination `Link`.

Minimal commands, adapted to the project:

```bash
# Replace with the repository's actual scripts; do not assume these exist.
pnpm exec openapi lint openapi.yaml
pnpm test -- contract
git diff --exit-code generated/
```

If a command is unavailable, report it as not run rather than claiming a pass.

## 6. Reviewing an OpenAPI change

Classify each change before merge:

| Change | Usually |
|---|---|
| Add an optional response field | Compatible |
| Add a new operation or resource | Compatible |
| Add an optional request field with a safe default | Compatible if old servers can ignore it |
| Remove or rename a field | Breaking |
| Change a type, format or unit | Breaking |
| Make an optional field required | Breaking |
| Add an enum value to a closed client enum | Breaking for strict clients |
| Narrow validation or lower a limit | Breaking |
| Change a status code or problem type | Breaking |
| Mark deprecated without removal | Compatible, with notice |

For a breaking change, use the mechanism and timeline owned by `api-design-versioning`. Do not hide a breaking change behind a patch version.

## 7. Contract-test scenarios

- **Happy path:** request matches the schema and the response validates against the documented success schema.
- **Validation:** an invalid field returns the documented status and problem type, with a safe pointer.
- **Auth:** unauthenticated and wrong-owner requests return the documented status and do not leak the object.
- **Conflict:** duplicate create or stale precondition returns `409` or `412` as documented.
- **Pagination:** first, middle, last, empty and invalid-cursor cases match the contract.
- **Compatibility:** a stored consumer fixture or generated client still compiles and parses the new response.

## OpenAPI review checklist

- [ ] The `openapi` version and schema dialect are recorded and consistent.
- [ ] Every operation has an `operationId`, parameters, request body and all responses.
- [ ] Error responses use the shared problem schema and the real media type.
- [ ] Examples parse and validate; no example contains secrets or real personal data.
- [ ] Security schemes match the deployed auth, and public operations are explicit.
- [ ] Deprecated operations and fields are marked with a replacement path.
- [ ] CI lints the document and fails on schema/service drift.
- [ ] Breaking changes are classified and routed to the versioning policy.

## Sources

- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.0.4* (for dialect differences). https://spec.openapis.org/oas/v3.0.4.html — accessed 2026-12-07.
- JSON Schema Organization, *JSON Schema Draft 2020-12*, 16 June 2022. https://json-schema.org/draft/2020-12 — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
