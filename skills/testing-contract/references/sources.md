# Contract-testing sources

## When to load this reference

Load when a contract recommendation depends on a specification version, when verifying a claim before citing it, or when recording what was reviewed for a compatibility decision.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Pact documentation | Site checked 2026-12-07 | Consumer-driven concepts, broker, verification | Opened 2026-12-07 |
| Pact implementation guides | Checked 2026-12-07; library major unknown | Language-specific contract APIs | Referenced |
| Pact Broker `can-i-deploy` | Checked 2026-12-07; CLI version unknown | Promotion gate concept | Referenced |
| Martin Fowler, *Consumer-Driven Contracts* | Article checked 2026-12-07 | Conceptual contract model | Opened 2026-12-07 |
| OpenAPI Specification | v3.2.1 at access, 2026-12-07 | Provider schema and diffing | Opened 2026-12-07 |
| JSON Schema | Draft 2020-12, 16 June 2022 | Schema validation and evolution keywords | Opened 2026-12-07 |
| Apache Avro documentation | Site checked 2026-12-07 | Event schema resolution | Referenced |
| Confluent Schema Registry evolution | Site checked 2026-12-07; registry version unknown | Compatibility levels | Referenced |
| RFC 9457, *Problem Details for HTTP APIs* | July 2023 | Error-shape contract | Referenced |
| RFC 9110, *HTTP Semantics* | June 2022 | Status, method and auth semantics | Referenced |

## Version-dependent advice

- **Contract library.** Pact-JS, Pact JVM, Pact .NET, Pact Go and Pact Python expose different APIs and matcher names. Read the installed package major before copying an example.
- **Broker CLI.** `can-i-deploy` flags and output change across CLI releases. Record the CLI version and read `--help` on the installed binary rather than reproducing a blog command.
- **Schema registry.** Compatibility levels (`BACKWARD`, `FORWARD`, `FULL`, transitive variants) and subject naming are registry-specific. Confirm the configured level and subject strategy.
- **OpenAPI.** 3.0 uses a Draft 4-derived schema subset with `nullable`; 3.1 and 3.2 use JSON Schema 2020-12. A diff tool that assumes one dialect can report false changes in another.
- **Avro and Protobuf.** Defaults, field numbering, enum handling and unknown-field behavior differ. Do not apply one format's rules to another.
- **Event delivery.** A schema compatibility verdict does not cover keys, partitioning, ordering, tombstones or consumer offsets.

## Claim-to-source map

| Claim | Source |
|---|---|
| A consumer-driven contract encodes the consumer's expectation, not the provider's full output | Pact documentation; Fowler, *Consumer-Driven Contracts* |
| Provider verification runs the real provider against published interactions | Pact documentation, verification section |
| A promotion gate should fail when compatibility is unknown | Pact Broker `can-i-deploy` workflow (operational rule) |
| OpenAPI 3.1 and 3.2 use JSON Schema 2020-12 | OpenAPI Specification, schema section |
| Error responses are part of the interface and can carry a stable type URI | RFC 9457 |
| `401` and `403` have different meanings | RFC 9110 |
| Registry compatibility levels constrain schema evolution but not business semantics | Registry documentation plus consumer inventory (inference) |
| Removing a field is breaking for consumers that read it | Compatibility matrix in [compatibility](compatibility.md) (engineering rule) |

## Citation rules

- Prefer the contract tool's official documentation, the specification body and the registry vendor's official docs.
- Record the page title, version or date shown, section and access date.
- Do not cite a search result, generated summary or undated blog as primary evidence.
- Do not invent a library version, CLI flag, registry default or compatibility guarantee.
- When the installed version is unknown, say so and gate the advice on discovery.

## Recording new evidence

Add a row to the register with the exact version and access date. If a source changes a rule used in the skill, update the skill and the reference together; do not leave two conflicting statements. For an intentional break, record the decision, owner, affected consumers and retirement date alongside the compatibility evidence.

## Sources

- Pact, *Documentation* (checked 2026-12-07): https://docs.pact.io/
- Pact, *Implementation guides* (checked 2026-12-07): https://docs.pact.io/implementation_guides
- Pact Broker, *can-i-deploy* (checked 2026-12-07): https://docs.pact.io/pact_broker/can_i_deploy
- Martin Fowler, *Consumer-Driven Contracts* (checked 2026-12-07): https://martinfowler.com/articles/consumerDrivenContracts.html
- OpenAPI Initiative, *OpenAPI Specification v3.2.1* (checked 2026-12-07): https://spec.openapis.org/oas/latest.html
- JSON Schema Organization, *JSON Schema Draft 2020-12* (checked 2026-12-07): https://json-schema.org/draft/2020-12
- Apache Software Foundation, *Avro documentation* (checked 2026-12-07): https://avro.apache.org/docs/
- Confluent, *Schema Registry schema evolution* (checked 2026-12-07): https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html
- RFC 9457, *Problem Details for HTTP APIs*, July 2023 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9457.html
- RFC 9110, *HTTP Semantics*, June 2022 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9110.html
