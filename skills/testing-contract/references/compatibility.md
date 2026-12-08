# Compatibility

## When to load this reference

Load when judging whether a schema or payload change can reach production without breaking a deployed consumer, when sequencing an expand/contract rollout, or when reviewing an intentional break. Style selection lives in [contract styles](contract-styles.md); gate mechanics live in [provider verification](provider-verification.md).

## 1. Direction first

Compatibility is meaningless without a direction. Write the rollout requirement down before inspecting the diff.

| Direction | Guarantee | When required |
|---|---|---|
| Backward | A new provider serves old consumers | Provider deploys before consumers; the common default |
| Forward | An old provider serves new consumers | Consumers deploy first, or a rollback must serve new clients |
| Full | Old and new combinations both work | Mixed-version fleets, blue/green or uncertain rollback |

A change can be backward compatible and forward breaking at the same time. Adding a required response field is safe for a consumer reading the new provider, but an old provider cannot satisfy a new consumer that expects it. Adding a required request field is the mirror image.

"Backward compatible" without a stated direction is an incomplete claim.

## 2. Field-change matrix

Read each row against the direction and the consumer's actual parser.

| Change | Backward (new provider, old consumer) | Forward (old provider, new consumer) | Hidden risk |
|---|---|---|---|
| Add optional field | Usually safe | Safe if the consumer tolerates absence | Consumer rejects unknown fields |
| Add required field | Safe for reads if always present | Breaks old providers | Producer must always supply it |
| Remove optional field | Breaks consumers that read it | Safe if old provider still sends it | Consumer falls back to a default silently |
| Remove required field | Breaking | Breaking when consumed | Stored data may still need it |
| Rename field | Breaking unless both names are emitted | Breaking unless the consumer accepts either | Alias cleanup never happens |
| Widen a type (int to number, string to enum text) | Usually safe for readers | Depends on the new consumer | Precision, format and parser strictness |
| Narrow a type | Breaking | Breaking for old values | Coercion hides the loss |
| Add enum value | Usually safe | Safe | Exhaustive switch, persisted value, UI mapping |
| Remove enum value | Breaking if any producer or row uses it | Breaking if the consumer expects it | Historical data and replays |
| Make optional required | Safe for reads if always present | Breaks old providers | Validation starts rejecting old rows |
| Make required optional | Breaks consumers that assume presence | Safe | Silent null handling |
| Change default | Usually accepted | Usually accepted | Behavior changes without a schema diff |
| Change format (date, money, ID) | Breaking for strict parsers | Breaking for strict producers | Timezone, precision, locale |
| Change error envelope or status | Breaking | Breaking | Retry logic and discriminators |
| Change auth or scope | Breaking | Breaking | Every consumer's credential and role |

"Usually" is not "always". The matrix narrows the question; it does not replace checking the consumer.

## 3. Semantics the schema cannot express

Schema diff tools miss meaning. Review these explicitly:

- **Units and scale.** `amount: 1000` means cents or dollars? A unit change is breaking without a type change.
- **Time zone and precision.** An ISO timestamp without an offset, or seconds versus milliseconds, breaks quietly.
- **Identifier meaning.** The same string type can change from opaque ID to email or from global to tenant-scoped.
- **Ranges and bounds.** A new maximum, minimum or page-size cap can reject previously valid requests.
- **Uniqueness and idempotency.** A new uniqueness rule changes which writes succeed.
- **Ordering.** A consumer that assumes insertion order breaks when the provider changes its sort or pagination.
- **Authorization and visibility.** A field can remain present but become null or forbidden for a role.
- **Error prose.** Consumers should branch on a stable code or `type`, not on a message.
- **Unknown fields.** Strict consumers fail on additions even when the schema says additive.

## 4. Error, auth and content negotiation

Treat these as part of the interface, not as operational detail:

| Surface | What to verify |
|---|---|
| Status codes | The consumer's success, validation, auth, conflict and retry branches |
| Error body | Stable discriminator, required fields, type URI or code |
| Auth | Scheme, token shape, scopes and the denied response |
| Content type | Request and response media types, charset and negotiation |
| Headers | Pagination, rate-limit, deprecation, correlation and cache headers the consumer reads |
| Compression/encoding | Whether the consumer can decode a newly enabled encoding |

A contract that only checks the happy-path JSON body can pass while every error branch is broken.

## 5. Expand/contract sequencing

When a change is not backward compatible in one step, sequence it:

1. **Expand the provider.** Emit both old and new shapes; accept both old and new requests where relevant.
2. **Migrate consumers.** Move each consumer to the new shape and record its deployed version.
3. **Verify mixed versions.** Run the compatibility gate for old consumers with the new provider.
4. **Contract the provider.** Remove the old shape only after no deployed consumer reads it.
5. **Clean up data and contracts.** Backfill or dual-write, then retire aliases, flags and old contracts.

Each step must be independently deployable and rollback-safe. Do not combine "add new" and "remove old" in one release unless the rollout genuinely guarantees no mixed-version window.

## 6. Intentional breaks

An intentional break is a product decision, not a failed check to silence.

- Name the affected consumers and versions.
- Announce the break and the migration path before shipping it.
- Choose a versioning mechanism: URI version, media type, header, new subject or new field.
- Keep the old interface working for the deprecation window.
- Record the retirement date and the owner of the removal.
- Update contracts only when the consumer expectation genuinely changes.

Never update a consumer contract to match the provider's new output as a way to make verification pass. That converts the gate into a rubber stamp.

## 7. API schema diffing

An OpenAPI or JSON Schema diff is useful, but review its blind spots:

| Diff usually catches | Diff may miss |
|---|---|
| Removed paths and operations | Semantic changes in a field with the same type |
| Removed or newly required properties | Runtime validation stricter than the schema |
| Type and enum changes | Header, auth and error behavior |
| Response status removal | Unknown-field policy and strict clients |
| Parameter location changes | Defaults, ranges and business rules |

Pair the diff with the consumer inventory and at least one real consumer contract or generated client. If the tool cannot see a change, the change still needs a decision.

## 8. Event evolution

For Avro, Protobuf or JSON Schema events:

- Check the registry's compatibility level and confirm it matches the intended direction.
- Add fields with defaults; never reuse a field number or name for a different meaning.
- Treat enum removal and required-field addition as breaking for readers.
- Verify the key, headers and tombstone behavior, not only the value schema.
- Confirm that a consumer replaying an old event can still decode it.
- Keep subject naming and version strategy consistent across producers.

A registry "compatible" verdict covers the schema under its configured rules. It does not prove that a consumer's business logic handles a new enum value or a null tombstone.

## 9. Review checklist

- [ ] Interface and consumer versions are named.
- [ ] Direction is stated and matches the rollout.
- [ ] Each change is classified against that direction.
- [ ] Error, auth and content-negotiation surfaces are checked.
- [ ] The consumer's parser tolerance is known, not assumed.
- [ ] An intentional break has an owner, migration path and retirement date.
- [ ] The gate is required and fails closed.
- [ ] Unverified consumers or paths are listed as residual risk.

## Sources

- OpenAPI Initiative, *OpenAPI Specification v3.2.1* (checked 2026-12-07): https://spec.openapis.org/oas/latest.html
- JSON Schema Organization, *JSON Schema Draft 2020-12* (checked 2026-12-07): https://json-schema.org/draft/2020-12
- Apache Software Foundation, *Avro documentation* (schema resolution and evolution; checked 2026-12-07): https://avro.apache.org/docs/
- Confluent, *Schema Registry schema evolution* (compatibility levels; checked 2026-12-07): https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html
- Pact, *Documentation* (compatibility and broker workflow; checked 2026-12-07): https://docs.pact.io/
- RFC 9110, *HTTP Semantics*, June 2022 (status and method semantics; checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9110.html
