# TypeScript contract failure modes

## When to load this reference

Load when a boundary accepted bad data, a schema and type disagree, a write accepted a privileged field, an error leaked a value, a serialized value changed meaning, or a deployed producer/consumer pair is out of step.

## Playbook: assertion instead of validation

**Symptom.** `const body = req.body as CreateOrder;` or a predicate such as `isCreateOrder` that checks only property names.

**Why it fails.** TypeScript erases types. An assertion changes the compiler's belief, not the runtime value. `quantity: "5"` or `quantity: -1` reaches the database.

**Recovery.**

1. Replace the assertion with a parse that accepts `unknown`.
2. Check every required field, its primitive type, its bounds and its enumerations.
3. Return a typed failure before any write.
4. Add a test that sends a wrong-typed field and asserts a 4xx and no write.

## Playbook: schema drift

**Symptom.** The runtime schema accepts `quantity` as a string, the static type says `number`, and consumers now handle two shapes.

**Recovery.**

1. Decide which definition is authoritative — normally the schema.
2. Derive the static type from the schema, or generate the schema from the type.
3. If both must be hand-written, add a compile-time equality check and a runtime fixture test.
4. Remove the second definition rather than documenting the difference.

## Playbook: over-posting / mass assignment

**Symptom.** A validated request is spread into an update: `repo.update(id, { ...body })`. A client supplies `role`, `ownerId` or `isAdmin`.

**Recovery.**

1. Stop spreading untrusted objects into persistence or privileged constructors.
2. Build an explicit allowlist mapper: `{ displayName: input.displayName }`.
3. Validate that server-owned fields are either rejected or ignored; test both.
4. Treat blocklists as insufficient: a newly added privileged field is bindable by default.

Authorization still runs after the write mapping. A field allowlist does not decide whether this caller may update this object.

## Playbook: prototype pollution

**Symptom.** A recursive merge of untrusted JSON changes behaviour elsewhere in the process, or a key named `__proto__` appears in input.

**Recovery.**

1. Reject `__proto__`, `constructor` and `prototype` keys in untrusted object paths.
2. Prefer `Object.create(null)` or `Map` for keyed data.
3. Avoid generic deep merge for request bodies; map known fields.
4. As defense in depth, consider the runtime's prototype controls, but do not rely on them instead of input handling.
5. Add a test that sends a dangerous key and asserts no prototype mutation.

## Playbook: redaction leak

**Symptom.** A validation error echoes the submitted password, token or full payload into the response or logs.

**Recovery.**

1. Return a stable code, a safe message and field paths only.
2. Log a correlation id and boundary metadata; never the raw body or headers.
3. Add a marker value to a test payload and assert it appears in neither response nor captured logs.
4. Check upstream client errors too: a third-party error body can contain credentials.

## Playbook: serialization lie

**Symptom.** A domain type says `Date` but JSON contains a string; an id says `number` but exceeds the safe integer range; `Map` serializes as `{}`.

**Recovery.**

1. Write the wire type as it actually is: ISO string, decimal string, array of entries.
2. Convert in one mapper and reject invalid values.
3. Test round-trip and boundary values, including the maximum safe integer and an invalid date.
4. Check both directions: producer output and consumer parse.

## Playbook: version skew

**Symptom.** A new required field rejects requests from an old client, or an old consumer ignores a changed meaning.

**Recovery.**

1. Make additions optional or defaulted during rollout.
2. Tolerate unknown fields on the consumer side unless the contract is explicitly closed.
3. Keep a fixture from the previous producer and run it in CI.
4. Deprecate with a date and an owner; remove only after the compatibility window.
5. For generated clients, pin the spec revision and regenerate deliberately.

## Playbook: trusting generated code

**Symptom.** A generated client compiles but calls a field the running service no longer returns.

**Recovery.**

1. Pin generator and spec versions; record both.
2. Diff regeneration in CI and require review for contract changes.
3. Run at least one integration check against a recorded or live response; state which.
4. Do not hand-edit generated files; fix the spec or the generator configuration.

## Playbook: validation in the wrong layer

**Symptom.** Every repository method re-validates the same object, or the HTTP handler trusts a cast because "the service validates it".

**Recovery.**

1. Validate once at the outer boundary and produce a named validated type.
2. Let internal functions accept that type without re-parsing.
3. If an internal layer can be called from another entry point, give it its own boundary and parser rather than defensive checks everywhere.
4. Measure before adding a second pass on a hot path.

## Reporting blocked work

If a fixture, upstream service or credential is unavailable, report the boundary as `unverified`. State what was checked statically, what could not be exercised, and the smallest fixture or access that would close the gap. Do not describe a type-check as proof of runtime behaviour.

## Sources

- TypeScript Handbook, “Narrowing”, last updated 2026-12-04; checked 2026-12-07.
- MDN, `JSON.stringify()` and `structuredClone()`, last modified 2026-10-26; checked 2026-12-07.
- OWASP Mass Assignment and Prototype Pollution Prevention cheat sheets, checked 2026-12-07.
- Node.js v26.14.0, “Modules: Packages”, checked 2026-12-07.
