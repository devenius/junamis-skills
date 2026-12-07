# TypeScript contract implementation

## When to load this reference

Load before writing or reviewing a boundary parser, DTO mapper, branded identifier, serialization layer, error envelope or contract test.

## 1. Boundary inventory

Complete one row per external source. Do not collapse HTTP body, query and headers into "request"; they have different producers and types.

| Source | Producer | Trust | Wire shape | Current type | Validation | Failure path | Owner |
|---|---|---|---|---|---|---|---|
| POST body | browser client | hostile | JSON object | `CreateOrder` by cast | none | 500 | checkout |
| Query string | browser / links | hostile | strings only | `OrderQuery` | ad hoc | 400 | checkout |
| Webhook body | payment provider | authenticated but untrusted | JSON | `unknown` | signature + schema | 202 / dead-letter | payments |
| Env var | deployment | operator-controlled, still unvalidated | string | `string \| undefined` | startup check | fail fast | platform |
| DB row | own database | trusted schema, stale possible | driver types | `UserRow` | migration constraint | 500 | identity |
| Generated client | OpenAPI spec | stale possible | generated types | generated | generator check | build failure | API |

Questions that expose gaps:

- Which producer can send this value, and what format does it actually send?
- Is absence distinguishable from `null`, empty string and zero?
- Which fields may the caller write, and which are server-owned?
- What happens during a rolling deploy where old and new producers coexist?
- Where is the value first trusted, and who owns that decision?

## 2. Schema strategy

Use the installed library first. When there is no library, choose against explicit constraints rather than popularity.

| Criterion | Question |
|---|---|
| Runtime | Does it run on every target (Node, browser, worker, edge)? |
| Bundle | Does the whole library ship, or is it tree-shakable? |
| Inference | Can the static type be derived from the schema? |
| Transforms | Can it trim, coerce, decode and refine in one pass? |
| Errors | Are paths and stable codes available without leaking values? |
| Formats | Does it emit or consume JSON Schema / OpenAPI when needed? |
| Maintenance | Is the installed major version supported and pinned? |

Hand-written guards are appropriate for a small, stable set of primitives or when adding a dependency is unacceptable. They must cover nested structure, arrays, enums, optionality and numeric bounds; a key-presence check is not validation.

Derive or align types:

- Prefer the installed library's output-inference type (for example `z.infer<typeof schema>` in Zod or `InferOutput<typeof schema>` in Valibot) so one definition wins.
- If the type is written by hand, add an equality check at compile time, for example a helper that only accepts two mutually assignable types. Confirm the exact utility types available in the installed compiler before using them.
- Generated clients are a third source. Pin the generator version and the spec revision; regenerate in CI and fail on an unexplained diff.

## 3. Wire, DTO and domain

Keep three shapes only when their invariants differ:

- **Wire**: exactly what arrives. Strings for dates and ids, nullable fields, unknown extras.
- **DTO/input**: the validated subset the caller may supply. No server-owned fields.
- **Domain**: the type internal code uses, with parsed dates, branded ids and required invariants.

Mapping rules:

- One named function per direction. Avoid spreading a row or request into a privileged object.
- Allowlist writable fields. A schema that validates types does not by itself prevent mass assignment.
- Convert units and names in the mapper, not at scattered call sites.
- Preserve the distinction between "absent" and "explicitly null" when the wire supports both.
- Keep unknown extra fields in a namespaced bag only if forward compatibility requires them; never merge them into the domain object.

```ts
interface UserRow {
  readonly id: string;
  readonly display_name: string;
  readonly created_at: string;
}

interface User {
  readonly id: UserId;
  readonly displayName: string;
  readonly createdAt: Date;
}

function toUser(row: UserRow): User | null {
  const id = parseUserId(row.id);
  const createdAt = new Date(row.created_at);
  if (id === null || Number.isNaN(createdAt.valueOf())) return null;
  return { id, displayName: row.display_name, createdAt };
}
```

The mapper returns a typed failure or `null`; it does not throw a string or silently substitute a default.

## 4. Branded identifiers

A brand prevents swapping `UserId` and `OrderId` at compile time. The runtime constructor is what makes the brand honest.

- Define the brand with a `unique symbol` or a readonly phantom property.
- Expose a parse function that validates the exact format and returns `T | null` or a result.
- Keep the cast inside that function, after the guard.
- Do not export a raw cast helper; a public `asUserId` reopens the hole.
- Test invalid prefixes, lengths, characters and the empty string.

Brands are not authorization. A valid-looking id still needs an ownership check at the resource boundary.

## 5. Serialization

| Value | JSON behaviour | Contract decision |
|---|---|---|
| `Date` | Serialized via `toJSON()` as an ISO string | Type the wire as string; parse to `Date` in the mapper; test invalid dates |
| `BigInt` | `JSON.stringify` throws | Encode as a decimal string; parse with an explicit range check |
| 64-bit integer as `number` | Precision loss above `Number.MAX_SAFE_INTEGER` | Use string or bigint on the wire; test the maximum |
| `undefined` | Omitted in objects, `null` in arrays | Decide absent versus null; do not rely on omission |
| `Map` / `Set` | Become `{}` | Convert to entries/arrays explicitly |
| `NaN` / `Infinity` | Become `null` | Reject non-finite numbers before serializing |
| Cyclic object | `JSON.stringify` throws | Do not serialize cycles; use an explicit graph format |
| Class instance | Own enumerable fields only; methods lost | Map to a plain DTO |

`structuredClone` preserves many richer types and cycles but is not JSON and is not available in every historical runtime. Choose one wire format and state it; do not mix the two silently.

## 6. Errors and redaction

Return a stable envelope:

```ts
type ContractError = {
  readonly code: "invalid_request" | "unsupported_version";
  readonly message: string;
  readonly fields?: readonly { path: string; code: string }[];
};
```

- `code` is stable and safe to branch on; `message` is safe to show.
- Field paths help the client; field values do not belong in the response.
- Log a correlation id, route, boundary name and field paths. Do not log the raw body, headers, tokens or passwords.
- Map internal exceptions to a generic error. Never expose stack traces or database messages.
- Test redaction by sending a marker secret and asserting it appears in no response or log capture.

## 7. Contract tests

Minimum suite per boundary:

1. A valid minimal payload produces the expected domain value.
2. Each required field missing produces a typed failure naming that path.
3. Wrong types are rejected, including numeric strings unless coercion is documented.
4. Extra fields follow the declared policy; privileged fields are never written.
5. Boundary values are accepted or rejected exactly as documented.
6. A fixture from the previous producer version still parses during the compatibility window.
7. A consumer fixture imports the packaged or generated artifact and compiles under the consumer's module mode.

For published contracts, keep the fixture in the repository and run it after packing. For upstream services, record whether the test used a live service, a recorded response or a hand-written fixture; do not describe a fixture as a live verification.

## Sources

- TypeScript Handbook, “Narrowing”, last updated 2026-12-04; checked 2026-12-07.
- Node.js v26.14.0, “Modules: Packages”, checked 2026-12-07.
- MDN, `JSON.stringify()` and `structuredClone()`, last modified 2026-10-26; checked 2026-12-07.
- OWASP Mass Assignment and Prototype Pollution Prevention cheat sheets, checked 2026-12-07.
- Zod 4.6 and Valibot documentation, checked 2026-12-07; installed versions must come from the project.
