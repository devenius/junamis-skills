# Models and validation

## When to load this reference

Load when defining or reviewing Pydantic request and response models for a FastAPI service: splitting input from output, constraining fields, rejecting unknown keys, serializing ORM objects, or migrating Pydantic 1 idioms to Pydantic 2. It covers FastAPI integration; general schema design remains with `api-design-rest` and `backend-validation`.

## Request and response separation

| Model | Contains | Must not contain |
|---|---|---|
| Request (`OrderCreate`) | Client-settable fields, constrained types | Server-owned IDs, totals, status, tenant, role |
| Internal domain input | Normalized values after validation | Transport-only fields such as headers or pagination |
| Response (`OrderRead`) | Public fields and computed values | Password hashes, internal cost, provider IDs, notes |
| Error | Stable code/type and safe message | Submitted secrets, SQL, stack traces |

A single model for input and output is the most common disclosure path: the client sends `status`, the handler passes the model through, and the ORM accepts it. Derive server-owned fields after parsing.

## Pydantic 2 configuration

| Setting | Use | Risk |
|---|---|---|
| `extra="forbid"` | Request models where unknown keys are suspicious | Breaks clients that add fields; treat as a contract change |
| `extra="ignore"` | Default; tolerant internal models | Typos and mass-assignment payloads are silently dropped |
| `strict=True` | Security-sensitive identifiers and enums | Coercion differences may break existing clients |
| `from_attributes=True` | Response models built from ORM objects | Exposes whatever the model declares; keep it narrow |
| `str_strip_whitespace=True` | User-entered names and codes | Can change meaningful whitespace in tokens |
| `populate_by_name=True` | Models using aliases internally | Alias and field-name ambiguity in docs |

```python
from typing import Annotated
from pydantic import BaseModel, ConfigDict, Field

class OrderCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    sku: Annotated[str, Field(min_length=1, max_length=64, pattern=r"^[A-Z0-9-]+$")]
    quantity: Annotated[int, Field(ge=1, le=1000)]
    note: Annotated[str | None, Field(max_length=500)] = None
```

## Constraints

| Field kind | Constraint | Where |
|---|---|---|
| String | Length, pattern, format | `Field(min_length=..., max_length=..., pattern=...)` |
| Integer | Bounds and multiple | `Field(ge=..., le=..., multiple_of=...)` |
| Decimal/money | Precision and scale | `Decimal` with `max_digits`/`decimal_places`; never `float` |
| Date/time | Timezone-aware | `AwareDatetime` or a validator that rejects naive values |
| Enum | Closed set, stable values | `StrEnum`/`Enum`; adding a value is a compatibility decision |
| List | Max length and item constraints | `Field(max_length=...)` plus item annotations |
| Nested object | Depth and total size | Bound depth and body size; validation cost grows |
| Secret | Redacted representation | `SecretStr` for configuration, not for response payloads |

FastAPI also applies parameter-level constraints with `Query`, `Path`, `Header` and `Body`. Use those for transport parameters and `Field` for body fields; do not duplicate the same rule in both places.

## Validators

- Use `field_validator` for one field's normalization or cross-field syntax.
- Use `model_validator(mode="after")` for invariants that need several fields.
- Raise `ValueError` with a safe message; FastAPI turns it into a 422 entry.
- Do not perform I/O, authorization or database lookups in a validator. Validation must be deterministic and local.
- Do not echo the submitted value in the error message; the default 422 body already includes an `input` field that may need redaction.

## Response behavior

- `response_model=OrderRead` or a return annotation both validate and filter output. Explicit `response_model` wins if both are present.
- `response_model_exclude_none=True`, `exclude_unset=True` and `exclude_defaults=True` change the payload and therefore the contract; document the choice.
- Returning an ORM object requires `from_attributes=True` on the response model and a loaded object; a lazy relationship can trigger I/O during serialization.
- `separate_input_output_schemas=True` (default in 0.165.2) may generate `OrderCreate` and `OrderRead` variants; generated clients rely on the distinction.
- A response model with a computed field must document whether the value is always present or conditional.

## Pydantic 1 to 2

| Pydantic 1 | Pydantic 2 |
|---|---|
| `class Config:` | `model_config = ConfigDict(...)` |
| `orm_mode = True` | `from_attributes=True` |
| `.dict()` / `.json()` | `.model_dump()` / `.model_dump_json()` |
| `parse_obj()` / `parse_raw()` | `.model_validate()` / `.model_validate_json()` |
| `validator(...)` | `field_validator(...)` / `model_validator(...)` |
| `Optional[str]` implicit default `None` | `str | None = None` is explicit |
| `Config.allow_mutation` | `model_config = ConfigDict(frozen=True)` for immutability |

FastAPI 0.165.2 requires Pydantic `>=2.9.0`. A Pydantic 1 codebase must migrate to native Pydantic 2 models; the `pydantic.v1` namespace is not a supported escape hatch on this FastAPI release, and mixing idioms in one module produces silent misbehavior.

## Transport limits

- `strict_content_type=True` (default since FastAPI 0.132.0) rejects JSON bodies without a valid JSON `Content-Type`. Confirm the client sends it before disabling the check.
- `max_body_size` (0.164.0+) bounds the whole request, including multipart overhead; exceeding it returns 413.
- `form_limits` bounds `max_fields`, `max_files` and `max_part_size`; parser violations return 400. Defaults are documented by FastAPI and may change; state the installed value if it matters.
- Validation runs after parsing. A body limit is not a substitute for field constraints, and a field constraint is not a body limit.

## Checklist

- [ ] Input and output models are separate where any field is server-owned.
- [ ] Unknown keys are rejected on security-sensitive input.
- [ ] Constraints cover length, range, enum and nesting.
- [ ] Validators are local and do not leak submitted values.
- [ ] Response models exclude internal and secret fields.
- [ ] ORM serialization is explicit and does not trigger lazy loads.
- [ ] Pydantic major is recorded and idioms match it.
- [ ] Content type and body limits are understood and tested.

## Sources

- FastAPI, *Response Model* — return type versus `response_model`, filtering and exclude options. https://fastapi.tiangolo.com/tutorial/response-model/ — accessed 2026-12-08.
- FastAPI, *Body — Fields*, *Query Parameter Models* and *Path Parameters and Numeric Validations*. https://fastapi.tiangolo.com/tutorial/body-fields/ — accessed 2026-12-08.
- FastAPI, *Strict Content-Type Checking*. https://fastapi.tiangolo.com/advanced/strict-content-type/ — accessed 2026-12-08.
- FastAPI, *Request Body Limits*. https://fastapi.tiangolo.com/advanced/request-body-limits/ — accessed 2026-12-08.
- Pydantic, *Models* — `ConfigDict`, extra handling, `model_validate`/`model_dump`, `from_attributes`. https://docs.pydantic.dev/latest/concepts/models/ — accessed 2026-12-08.
- Pydantic, *Fields* and *Validators*. https://docs.pydantic.dev/latest/concepts/fields/ — accessed 2026-12-08.
- Pydantic, *Migration guide* — Pydantic 1 to 2 API and behavior changes. https://docs.pydantic.dev/latest/migration/ — accessed 2026-12-08.
