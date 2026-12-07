# Versioning failure modes

## When to load this reference

Load when a compatibility promise failed, a version is not behaving as expected, a deprecation is ignored, a schema diff passed but a consumer broke, or a retirement is about to remove a route with unclear usage.

## Policy and mechanism failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Two versions exist, nobody knows the difference | A version was added without a policy | Version table, changelogs, route code | Write the promise and the change history; merge if behavior is identical |
| Version prefix added to every new API by default | Reflex, not a decision | Consumer set and change cadence | Remove the prefix until a breaking change requires selection |
| `v2` returns different business results | Duplicated logic in two adapters | Side-by-side responses for the same operation | Share one domain core; adapt representation only |
| Version selected by body field | Client and server disagree on precedence | Requests with URL, header and body version | Choose one transport-visible mechanism; reject conflicting values |
| Date version is mistaken for a semantic promise | Date used as a compatibility policy | Published docs and actual changes | Publish the classification; the date only labels a snapshot |
| Five live versions | No support window or owner | Version inventory and traffic | Cap supported versions; retire on a schedule |

## Classification failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Patch release breaks an SDK | Change classified by release number, not behavior | Schema diff and failing consumer | Revert or add a compatibility layer; gate future diffs |
| Removed field returns `null` silently | Field kept in schema but no longer populated | Response for an old client | Restore the value or version the removal |
| New required input breaks integrations | Optional field made required in place | Old request fixtures | Make it optional with a default, or version the change |
| Enum addition breaks clients | Clients generated a closed union | Client parser and crash log | Treat enums as open or version the enum |
| Default sort changed unnoticed | No behavioral diff check | Page contents before and after | Restore the default or expose an explicit sort |
| Error code meaning changed | Reused a code for a new condition | Old consumer branch | Add a new code; deprecate the old one |

## Schema-evolution failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Old protobuf reader decodes garbage | Field number reused | Wire trace and `.proto` history | Reserve the number; add a new field; ship a fix |
| Removed enum value now means another state | Numeric or string value reused | Schema history and consumer mapping | Reserve the value; introduce a new one |
| GraphQL client sends a removed field | Field deleted before the notice period | Operation document and error | Restore the field; use `@deprecated` first |
| JSON field renamed but old clients still parse | Serializer alias removed | Response and client fixture | Keep the alias for the window; document the mapping |
| Webhook signature fails after a payload change | Signature computed over a re-serialized body | Raw body versus canonical JSON | Verify over the exact raw bytes; keep field order stable |
| Schema registry accepts a breaking change | Compatibility mode not set or not enforced | Registry config and diff | Set the mode; fail CI on breaking diffs |

## Deprecation failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Usage unchanged after notice | Header only, no direct contact | Active keys and last-seen dates | Contact owners; extend the date; publish a migration guide |
| `Sunset` earlier than `Deprecation` | Separate configuration sources | Response headers | Derive both from one record; reject inverted dates |
| `Deprecation` parsed as an HTTP-date | Wrong syntax | Header value and client parser | Use the Structured Field `@seconds` form |
| Clients ignore `Sunset` and break | Header is a hint; nobody watched it | Support tickets and logs | Restore the route, re-notice, choose a new date |
| Deprecated route still gets new features | No freeze policy | Commit history and changelog | Freeze the old version; only security fixes |
| Removal based on "no tickets" | No telemetry | Request counts and key activity | Reinstate, measure by key, then decide |

## Rollout and retirement failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Canary passes, full rollout fails | Canary too small or unrepresentative | Error rate by key and payload mix | Widen the canary; compare business outcomes |
| Old route deleted while a consumer is live | Inventory incomplete | Gateway logs by version and key | Restore the route; re-notice with a new date |
| Database column dropped too early | Schema and data migration coupled to release | Migration history and errors | Restore from backup; separate code and data retirement |
| Contract test passes against a mock | Mock schema drifted from the service | Fixture versus deployed response | Validate against the real artifact or a recorded contract |
| Rollback unavailable after sunset | Old deployment removed | Deployment history | Keep the old artifact and schema until the grace window |
| Version telemetry missing | Logs do not record version or key | Log schema and dashboard | Add version/key dimensions before the next change |

## Diagnostic sequence

1. Identify the exact consumer, version, key and request that failed.
2. Capture the request, response, schema version and deployment revision together.
3. Classify the failure: policy, mechanism, change classification, schema evolution, deprecation, rollout or test gap.
4. Check the written promise and the change record; if either is missing, write the current behavior down first.
5. Fix the smallest layer: restore the old behavior, correct the classification, or add the missing gate.
6. Add a regression fixture from the oldest supported consumer.
7. Record what remains unverified and the next check.

## Stop conditions

Stop and report `blocked` when the active consumer inventory is unknown, the compatibility promise does not exist, usage telemetry cannot distinguish versions, or a removal has no rollback. Do not remove a route because a dashboard says "low traffic" without checking the last-seen window and the owning team.

## Sources

- RFC 9745, *The Deprecation HTTP Response Header Field*, March 2025. https://www.rfc-editor.org/rfc/rfc9745.html — accessed 2026-12-07.
- RFC 8594, *The Sunset HTTP Header Field*, May 2019. https://www.rfc-editor.org/rfc/rfc8594.html — accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- Protocol Buffers, *Language Guide (proto3)*, reserved fields. https://protobuf.dev/programming-guides/proto3/ — accessed 2026-12-07.
- GraphQL Foundation, *GraphQL Specification*, deprecation. https://spec.graphql.org/ — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*, API9. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
