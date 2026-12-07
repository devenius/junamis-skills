# Contract-test failure modes

## When to load this reference

Load when a contract gate is red, a compatibility verdict is contested, a provider verification is flaky, or a release is about to bypass the gate. Recovery steps assume the interface and compatibility direction are known; if they are not, return to [contract styles](contract-styles.md).

## 1. Diagnostic sequence

1. **Identify the artifact.** Which contract, consumer version and provider revision failed?
2. **Classify the failure.** Contract mismatch, provider state, environment, auth, broker or tooling.
3. **Reproduce narrowly.** Re-run only the failing interaction with the same state and identity.
4. **Compare expectations.** Is the consumer expecting something it actually needs, or a snapshot of the provider?
5. **Check deployment reality.** Is the consumer version still deployed? Is the provider revision the one being promoted?
6. **Decide.** Fix the provider, migrate the consumer, retire the contract, or use an owned override.
7. **Record.** Keep the failing interaction, provider log and verdict.

Do not start by editing the contract. That is the most common way to turn a real compatibility break into a green build.

## 2. Failure catalogue

| Failure | Symptom | Root cause | Recovery |
|---|---|---|---|
| Self-fulfilling contract | Provider changes; contract updated; everything green | Contract generated from the provider's full output | Restore consumer-owned expectations; review contracts as consumer needs |
| Stale contract | Gate blocks a service nobody runs | Deployment records missing; contracts never retired | Confirm deployment state, then retire with an owner and date |
| Unbounded matrix | Slow CI; failures for old versions | Every historical consumer version treated as live | Prune to deployed and release-blocking versions |
| Shared provider state | Passes alone, fails together or in parallel | One mutable database or tenant for all interactions | Isolate state per interaction or worker; unique keys |
| State setup uses the tested path | Contract failure hides a setup failure | State created through the endpoint under test | Create state through a test-only seam or direct fixture |
| Auth mismatch | 401/403 on every interaction | Wrong token, role, tenant or header | Use the consumer's real auth shape and an ephemeral identity |
| Only happy path modeled | Passes while denied and error branches break | No negative interactions | Add forbidden, missing, malformed and expired cases |
| Error shape ignored | Status matches; client still breaks | Contract checks body but not error discriminator | Model the stable code or `type`, not prose |
| Enum change wave | Verification green; consumer switch fails | Consumer handles values exhaustively | Inventory consumers and persisted values; treat removal as breaking |
| Event envelope gap | Value schema compatible; consumer misses events | Key, headers, partitioning or tombstone changed | Model the consumed envelope and delivery semantics |
| Broker outage recorded as pass | Gate says compatible with no data | Fail-open configuration or skipped step | Fail closed; retry; mark unknown |
| Silent gate bypass | Release ships without a verdict | Required check not enforced or manually skipped | Make the check required; require an owned, expiring override |
| Override with no expiry | Permanent exception nobody owns | Emergency bypass copied into policy | Add owner, reason and expiry; audit and remove |
| Version drift in CI | Local pass, CI fail | Different provider image, database or time zone | Pin versions and record the environment |
| Production data in states | Personal data in fixtures or logs | Convenience copy from staging or production | Stop, remove, rotate exposed credentials, synthesize |

## 3. False compatibility

A compatibility verdict can be wrong in both directions.

**False pass** — the gate says compatible but a consumer breaks:

- the consumer's real parser is stricter than the contract matcher;
- the consumer depends on a field or error string never modeled;
- the change affects semantics, units or defaults rather than shape;
- the contract was updated to match the provider;
- the gate checked only one environment or one consumer version;
- the provider response was mocked.

**False fail** — the gate blocks a change that is actually safe:

- a stale contract for a retired consumer;
- a matcher that pins an incidental value such as a generated ID;
- a provider state that differs from the consumer's real data;
- an environment or auth problem misreported as incompatibility;
- a schema diff that flags an additive change without checking the consumer.

For either direction, collect the actual request, response, contract and consumer version before changing policy.

## 4. Broker and registry outages

| Situation | Safe action | Unsafe action |
|---|---|---|
| Broker unreachable | Retry with backoff; fail the job as unknown | Treat missing data as compatible |
| Contract not published yet | Wait for the consumer job or publish from a trusted build | Verify an old contract silently |
| Deployment record missing | Rebuild from the release manifest or block | Assume every version is live forever |
| Registry unavailable | Use the last verified schema and mark the check unknown | Skip the schema check and promote |
| Incompatible result from cache | Recompute for the candidate revision | Trust a verdict from another commit |

An "unknown" verdict is not a pass. If the release must proceed, require an explicit override with an owner, scope and expiry, and record the risk.

## 5. Contract scope creep

Contracts rot when they try to be integration tests:

- asserting internal call counts, SQL or logs;
- copying the full provider response instead of consumed fields;
- checking every enum value the provider might emit;
- testing business rules that belong in unit or integration tests;
- requiring a full seeded environment for one interaction;
- treating the contract as proof of authorization policy.

Keep the contract at the interface the consumer actually uses. Move deeper behavior to the layer that can prove it honestly.

## 6. Stale-contract hygiene

Run this review on a schedule and before a major release:

- [ ] Every published contract maps to a deployed consumer version or a retirement decision.
- [ ] Every retired consumer's contract is archived with a date and owner.
- [ ] Every contract has a last-verified timestamp.
- [ ] Every provider revision in a release has a verification result.
- [ ] Every override is listed with owner and expiry.
- [ ] The compatibility direction is still the one the rollout uses.
- [ ] Error, auth and event-envelope coverage still matches the interface.

## 7. Reporting a blocked gate

When the gate cannot produce a trustworthy verdict, report:

- what was attempted and the exact command;
- the failing consumer, version and interaction;
- whether the cause is contract, provider, auth, environment or broker;
- what is unknown and which release decision it affects;
- the safe fallback (narrower verification, integration test, staged rollout);
- the owner and expiry of any temporary override.

Never write "contract tests pass" when verification was skipped, partially run or executed against a mock.

## Sources

- Pact, *Documentation* (broker, verification and troubleshooting; checked 2026-12-07): https://docs.pact.io/
- Pact Broker, *can-i-deploy* (checked 2026-12-07; verify the installed CLI): https://docs.pact.io/pact_broker/can_i_deploy
- Martin Fowler, *Consumer-Driven Contracts* (checked 2026-12-07): https://martinfowler.com/articles/consumerDrivenContracts.html
- OpenAPI Initiative, *OpenAPI Specification v3.2.1* (checked 2026-12-07): https://spec.openapis.org/oas/latest.html
- Confluent, *Schema Registry schema evolution* (checked 2026-12-07): https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html
