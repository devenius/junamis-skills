# Provider verification

## When to load this reference

Load when defining provider states, selecting auth for verification, running contracts against a provider in CI, or diagnosing a verification failure that may be the environment rather than the contract. Style selection is in [contract styles](contract-styles.md); change classification is in [compatibility](compatibility.md).

## 1. What verification runs

Provider verification replays the interactions a consumer published against the provider's real implementation. For each interaction it must:

1. put the provider into the named state;
2. send the request with the consumer's headers, auth and body;
3. compare the actual response with the expected status, headers and body according to the contract's matchers;
4. tear the state down or isolate it for the next interaction.

Verify against the provider revision that is about to be promoted, not an old build and not a hand-written mock of the provider. If verification runs against a mock, it proves the mock.

## 2. Provider states

A provider state is the precondition an interaction needs: "an order exists for this customer", "the tenant is suspended", "the user lacks the admin role".

| Property | Requirement |
|---|---|
| Deterministic | The same state name produces the same relevant data every run |
| Isolated | Created for this verification; not shared with another test or environment IAM user |
| Minimal | Only the rows and configuration the interaction reads |
| Synthetic | No production or live customer data; obvious fake identities |
| Addressable | The state name maps to a documented setup function, not a manual checklist |
| Negative-aware | States for absent, forbidden and expired cases exist where the contract covers them |
| Idempotent | Re-running verification does not accumulate duplicate data or fail on leftovers |

Implementation options, in order of preference: an in-process setup hook in the provider test suite; a test-only state endpoint on an isolated provider instance; a seed script against an empty database; a shared staging fixture only when nothing else is possible, with the isolation limit stated.

Do not let state setup call the same business logic the interaction is testing. If creating the order uses the endpoint under test, a failure in that endpoint becomes a setup failure and hides the contract verdict.

## 3. Authentication

- Verification must use the same auth mechanism the consumer uses: API key, bearer token, mTLS, signed request or session cookie.
- Create an ephemeral test identity with the minimum role and tenant the interaction needs.
- For denied interactions, use an identity that is genuinely forbidden, not a missing header unless that is the contract.
- Never commit broker tokens, provider credentials or long-lived production keys. Read them from CI secrets or a local test environment.
- Record which role and tenant each interaction used; a contract that passes as admin can hide a consumer's forbidden read.
- If auth cannot be reproduced faithfully, verify the public shape and report the auth gap as uncovered.

## 4. Isolation and data

| Decision | Safe default | Watch out for |
|---|---|---|
| Database | Empty test database or schema per verification run | Shared staging with other suites |
| Tenant | One synthetic tenant per run | Cross-tenant reads masked by a global admin |
| Identity | Ephemeral user with a unique key | Shared account mutated by parallel jobs |
| Clock | Fixed or injected where time affects the response | Date-dependent states around midnight |
| IDs | Returned by the setup, not hard-coded | Auto-increment assumptions |
| Cleanup | Remove only what the run created, in dependency order | Truncating a shared schema |
| Files/objects | Temporary bucket prefix | Overwriting another run's objects |

Parallel verification needs unique state names or unique tenant keys. Two workers creating "order 1" in the same schema will interfere even if the contract is correct.

## 5. Separating failure causes

A red verification does not automatically mean a broken contract. Classify before editing anything:

| Symptom | Likely cause | Evidence to collect |
|---|---|---|
| State setup throws | Missing dependency, migration or seed | Provider log, stack trace, state name |
| Request rejected by auth | Wrong role, expired token or missing scope | Status, auth scheme, identity used |
| Response differs in one field | Real contract mismatch or changed format | Actual versus expected payload, provider revision |
| All interactions fail to connect | Provider did not start or wrong base URL | Startup log, health check, port |
| Verification passes locally, fails in CI | Environment, time zone, version or data drift | CI image, env vars, provider commit |
| Broker fetch fails | Network, token or published contract missing | Broker status, contract version, consumer branch |
| Matcher too strict | Contract asserts a value the provider may vary | Matcher type, consumer need |

Report the class. "Provider verification failed" without a class sends the team to the wrong fix.

## 6. What verification does not prove

- That the consumer's production deployment uses the same base URL, headers and auth.
- That the provider's business logic is correct beyond the modeled interaction.
- That authorization policy is complete; only the roles exercised are covered.
- That the event is delivered, ordered or partitioned correctly.
- That the database migration preserving old data is safe.
- That the UI renders the response correctly.

Route those to integration, end-to-end, load or migration testing. State them as uncovered in the report.

## 7. CI workflow

A robust sequence:

1. **Consumer job.** Run consumer tests that generate contracts. Publish them with the consumer version and branch when the build is trusted.
2. **Provider job.** On provider change, fetch the contracts for consumers that are deployed or about to deploy, start the provider with isolated dependencies, run verification, and publish the result.
3. **Deployment record.** Record each application version in each environment after a successful deploy.
4. **Promotion gate.** Ask the broker whether the candidate provider is compatible with every consumer in the target environment. Block on "no" or "unknown".
5. **Artifacts.** Keep the verification log, provider revision, contract versions and a machine-readable result.

| Gate state | Action |
|---|---|
| Compatible | Allow promotion |
| Incompatible | Block; show the failing interaction and consumer |
| Unknown (broker/network/provider unavailable) | Block or retry; never treat as compatible |
| Override | Require an owner, reason, scope and expiry; record it |

Cache dependencies and provider images to keep the job bounded, but do not cache the compatibility verdict across revisions.

## 8. Stale contracts and retired consumers

A contract is stale when it no longer maps to a deployed consumer version. Staleness causes two failures: a gate that blocks releases for a service nobody runs, and a provider that keeps compatibility burden for a client that no longer exists.

- Record deployments so the broker can tell which versions matter.
- Tag contracts with the consumer version and branch.
- Review last-verified dates and deployment records together.
- Retire a contract only after confirming no deployed consumer uses it, with an owner and a date.
- Re-verify before deleting if the consumer might return during a rollback.

## 9. Verification record

Keep this with the result:

| Field | Example |
|---|---|
| Interface and contract version | `orders-api` consumer `web@2026.12.1` |
| Provider revision | commit or image digest |
| Consumer versions covered | deployed tags from the broker |
| States exercised | `order-exists`, `order-missing`, `user-forbidden` |
| Auth identities | role and tenant class, never the secret |
| Result | pass, fail or unknown, with failing interaction |
| Environment | CI image, database version, region if relevant |
| Uncovered | paths, roles, event semantics or migrations not exercised |

## Sources

- Pact, *Documentation* (provider verification, states and broker; checked 2026-12-07): https://docs.pact.io/
- Pact, *Implementation guides* (checked 2026-12-07; verify the installed library major): https://docs.pact.io/implementation_guides
- Pact Broker, *can-i-deploy* (checked 2026-12-07; verify the installed CLI): https://docs.pact.io/pact_broker/can_i_deploy
- OpenAPI Initiative, *OpenAPI Specification v3.2.1* (checked 2026-12-07): https://spec.openapis.org/oas/latest.html
- RFC 9110, *HTTP Semantics*, June 2022 (auth and status semantics; checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9110.html
