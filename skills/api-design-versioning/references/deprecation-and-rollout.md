# Deprecation, contract tests and rollout

## When to load this reference

Load when a version or operation is being retired, when a deprecation notice has not reduced usage, when contract tests must catch a regression, or when old and new versions must run together during a rollout.

## 1. Deprecation is a stage, not a deletion

RFC 9745 separates three ideas:

| Signal | Meaning | Header |
|---|---|---|
| Deprecation policy | How the provider handles deprecation, possibly before any specific retirement | `Link: <...>; rel="deprecation"` |
| Deprecated | This resource is, or will be, deprecated; behavior is unchanged | `Deprecation: @<unix-seconds>` |
| Sunset | This resource is expected to become unresponsive at a date | `Sunset: <HTTP-date>` |

Rules from the specifications:

- `Deprecation` is a Structured Field date (RFC 9651), written as `@` plus Unix seconds. It may be in the past or the future.
- The act of deprecation does not change behavior; a deprecated resource still works as before.
- `Sunset` is an HTTP-date and applies to the resource that returns it; a documented policy may give it wider scope.
- `Sunset` must not be earlier than `Deprecation`. A contradiction is a configuration bug.
- `Link` with `rel="deprecation"` points to human-readable deprecation documentation; `rel="sunset"` points to retirement information.

Example response:

```http
HTTP/1.1 200 OK
Deprecation: @1767225600
Sunset: Wed, 30 Jun 2027 23:59:59 GMT
Link: <https://developer.example.com/deprecations/orders-v1>;
      rel="deprecation"; type="text/html"
Link: <https://developer.example.com/deprecations/orders-v1#sunset>;
      rel="sunset"; type="text/html"
```

Headers alone are a weak channel. Pair them with direct contact, a changelog, SDK release notes and a migration guide.

## 2. Build a retirement timeline

| Phase | Duration | Actions | Exit criterion |
|---|---|---|---|
| Announce | Day 0 | Publish policy, migration guide and dates; email must-not-break consumers; add headers | Notice sent to every active key owner |
| Migrate | Notice period | Provide the replacement, examples and support; track adoption by version and key | Adoption above the agreed threshold |
| Freeze | Last 30 days | No new features on the old version; only security fixes; reminder to remaining keys | No unexplained active keys |
| Sunset | Date | Return the documented behavior (`410` or `404`) or redirect; keep logs | Old route removed or read-only |
| Remove | After a grace window | Delete code, schema and docs; archive the contract | No traffic and no rollback need |

Choose the notice period from the contract and risk, not from convenience. A security vulnerability may shorten it; document the exception.

## 3. Measure adoption

Track at least:

- requests per version, operation and API key;
- distinct active keys per version, and last-seen timestamps;
- error rate per version;
- SDK version distribution where the SDK reports it;
- integrations that have never called the replacement.

An "inactive" key can still be a quarterly batch job. Before removal, contact the owner and check the last-seen window against the business cadence.

## 4. Contract tests that catch regressions

| Layer | What it checks | Runs |
|---|---|---|
| Schema diff | Removed fields, narrowed types, new required inputs, reused protobuf numbers, removed enum values | Every pull request |
| Backward compatibility | Old schema accepts new documents, or old consumer fixture validates against new schema | Every pull request |
| Consumer contract | A recorded consumer request/response pair still matches | Every pull request or nightly |
| Behavioral | Defaults, sort, pagination, status codes and problem types unchanged | Integration suite |
| Deprecation metadata | `Deprecation`/`Sunset` present and correctly ordered on deprecated routes | Integration suite |
| Generated client | Old generated client compiles and parses a new response | CI |

Rules:

- Test against the real artifact or a recorded contract, not a hand-written mock that can drift.
- Keep at least one fixture from the oldest supported consumer.
- Fail the build on an unclassified breaking diff; require an explicit override with a record.
- Do not let the compatibility check be optional or advisory; a warning nobody reads is not a gate.

Example CI sequence, adapted to the project:

```bash
# Replace with the repository's actual commands.
pnpm exec openapi diff previous.yaml current.yaml --fail-on-breaking
pnpm exec buf breaking --against '.git#branch=main'
pnpm test -- contract
```

Report a command as not run when the tool is absent.

## 5. Dual serving and rollout

| Strategy | Use when | Risk |
|---|---|---|
| Shared domain core, two adapters | Both versions express the same business rules | Adapter drift; test both paths |
| Version router at the gateway | Old and new deployments coexist | Routing rules diverge from the contract |
| Feature flag per consumer | A pilot needs the new behavior early | Flag debt and inconsistent behavior |
| Blue/green deployment | The whole surface switches at once | Old version must still be reachable |
| Canary by key or percentage | A new version needs production evidence | Small samples hide tail failures |

Sequence:

1. Deploy the new version alongside the old one; do not remove the old route.
2. Route a canary group; compare error rate, latency and business outcome.
3. Keep one domain core; adapt only representation and transport.
4. Watch adoption and regressions for the agreed window.
5. Freeze the old version, then sunset it on the published date.
6. Keep the old deployment and schema restorable until the grace window ends.

## 6. Rollback

A retirement plan needs a rollback even after the announcement:

- Keep the old route deployable until the sunset date plus a grace window.
- Keep the old schema and database shape readable; do not drop columns on the same release.
- If a consumer appears after removal, offer a documented bridge or restore the route and re-notice.
- Record the rollback owner and the trigger (error rate, missing consumer, failed canary).

## 7. Retirement checklist

- [ ] The compatibility promise and notice period are published.
- [ ] Every active consumer key is inventoried and owned.
- [ ] The replacement is documented with examples and a migration guide.
- [ ] `Deprecation` and `Sunset` are emitted and correctly ordered.
- [ ] `Link rel="deprecation"` and `rel="sunset"` resolve.
- [ ] Adoption telemetry is visible and the threshold is met.
- [ ] Schema diff and old-consumer contract tests pass.
- [ ] A canary and a rollback are defined.
- [ ] The removal date and post-removal behavior are documented.
- [ ] Code, schema and docs are removed only after the grace window.

## Sources

- RFC 9745, *The Deprecation HTTP Response Header Field*, March 2025. https://www.rfc-editor.org/rfc/rfc9745.html — accessed 2026-12-07.
- RFC 8594, *The Sunset HTTP Header Field*, May 2019. https://www.rfc-editor.org/rfc/rfc8594.html — accessed 2026-12-07.
- RFC 8288, *Web Linking*, October 2017. https://www.rfc-editor.org/rfc/rfc8288.html — accessed 2026-12-07.
- RFC 9651, *Structured Field Values for HTTP*, September 2024. https://www.rfc-editor.org/rfc/rfc9651.html — accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*, API9. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
