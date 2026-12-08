---
name: technical-documentation-api-documentation
description: "Use when writing, reviewing or generating documentation for an HTTP, RPC or GraphQL API: reference pages, OpenAPI descriptions, authentication and authorization guides, error catalogs, runnable request examples, pagination and rate-limit notes, versioning, deprecation and compatibility statements. Keeps prose aligned with the machine-readable contract, makes every example executable, and validates the docs in CI. Do not use for internal architecture notes, operational runbooks, or implementing the API itself."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: technical-documentation
  category: foundation
  kind: capability
---

# API documentation

## Purpose and activation

Produce API documentation that lets a client developer authenticate, make a correct call, handle every documented error and decide whether an upgrade is safe. The contract is the source of truth; prose and examples are checked against it, not remembered from it.

Activate for:

- "Document this endpoint", "write the API reference", "add examples for the payments API".
- "Review our OpenAPI description", "the docs say 404 but the API returns 422".
- "Explain how auth works for this API", "document pagination and rate limits".
- "Write the error catalog", "add deprecation and migration notes".
- "Decide what is generated and what we write by hand".
- A docs-as-code pipeline that must validate specs, examples and links.

The deliverable is a durable document plus its validation evidence, not a chat summary. Do not activate for a chat answer with no durable artifact, or for a change to API code that only touches comments.

## When not to use

| Situation | Use instead |
|---|---|
| The document is an internal architecture or design note | `technical-documentation` |
| The deliverable is an operational procedure with rollback and escalation | `technical-documentation-runbooks` |
| Existing API docs drift and the tree needs restructuring, ownership or deprecation cleanup | `technical-documentation-documentation-maintenance` |
| The question is what an external API or version actually does | `technical-documentation-research` |
| The task is to implement or change authentication or authorization | `authentication-authorization` |
| The task is secret storage, rotation or exposure response | `security-secrets` |
| The deliverable is a general README, ADR or handoff | `technical-documentation` |

## Project discovery

Establish these before writing. Record the answers with the document.

1. **Contract source of truth.** Which artifact defines the API: an OpenAPI document, JSON Schema, GraphQL SDL, protobuf, generated client, or code annotations? Name the path and the commit.
2. **Specification and tooling versions.** OpenAPI version (3.0.x, 3.1.x or 3.2.x), JSON Schema dialect, generator, linter and docs framework from the manifest or lockfile. Behavior differs between OAS versions.
3. **Audience and task.** A first-time integrator, an SDK author or an operator? State the job: "list invoices with pagination and retry on 429".
4. **Authentication model.** API key, bearer token, OAuth 2.0 flow, mTLS or signed requests; scopes and where credentials come from.
5. **Lifecycle policy.** How versions are named, what the support window is, how deprecation is announced, and where the changelog lives.
6. **Environment.** Base URLs for sandbox and production, test data, rate limits, idempotency rules.
7. **Conventions and constraints.** Existing docs tree, front matter, code-sample languages, style guide, licensing, and what may not be published.
8. **Acceptance criteria.** The example request that must succeed, the errors that must be documented, the links that must resolve, and the reviewer who represents the client.

## Workflow

1. **Frame the reader and the task.** One sentence: after reading, an integrator can make a first authenticated call and recover from the documented errors.
2. **Pin the contract.** Read the specification at the exact revision. Note operations, parameters, request and response schemas, status codes, media types, security schemes and servers.
3. **Validate the contract before documenting it.** Run the project's spec linter. A description that fails its own schema cannot be a documentation source.
4. **Split by Diátaxis need.** Reference pages answer "what exactly does this do"; how-to guides answer "how do I accomplish X"; explanation answers "why is it designed this way". Do not mix a tutorial into a reference entry.
5. **Write reference entries from the contract.** For each operation: purpose, method and path, auth and scopes, parameters, request body, responses by status code, error types, rate-limit notes, idempotency and a link to related concepts.
6. **Write runnable examples.** Use curl and at least one language the project supports. Include auth, a realistic payload, and the expected response with status code. Never use production secrets.
7. **Document authentication as a flow.** Where to get a credential, how to send it, how to refresh or rotate it, scopes, common 401 and 403 causes, and what must never be logged.
8. **Build an error catalog.** Every documented status code and problem type: cause, machine-readable code, retryable or not, client action, and support path. Follow the API's error format; RFC 9457 problem details if the API uses it.
9. **Cover the operational contract.** Pagination (cursor and limit semantics), filtering, sorting, rate limits, retries with backoff, idempotency keys, timeouts, and long-running operations.
10. **State versioning, compatibility and deprecation.** Name the version scheme, the compatibility promise, the deprecation notice, the sunset date and the migration path. Do not promise compatibility the team has not agreed to.
11. **Decide generated versus hand-written.** Generate what must not drift (schemas, endpoints, status codes). Hand-write what machines cannot infer (tasks, tradeoffs, auth flows, failure recovery, migration). Keep the generated region clearly marked.
12. **Validate in docs-as-code.** Run the spec linter, example execution, sample-response schema checks, markdown lint and link check. Fix or explicitly mark what cannot run.
13. **Review and report.** Name the contract revision, what ran, what did not, and the remaining gaps with owners.

### Generated and hand-written content

- **Generate:** operation summaries and paths, parameter tables, request and response schemas, status codes, enum values, auth scheme names, and server URLs. These must match the contract exactly and are cheap to regenerate.
- **Hand-write:** the first-call quickstart, auth flows and token lifecycle, error recovery and retry guidance, pagination and rate-limit strategy, idempotency, compatibility promises, deprecation and migration guides, and cross-endpoint tasks.
- **Mark the seam:** put generated material in a clearly labeled region or file, record the generator and its version, and fail CI when the committed output differs from a fresh generation.
- **Review the human layer:** generated pages still need a reader test. If the generated reference is unreadable, the fix belongs in the source descriptions, tags and examples, not in post-processing.

### Choosing example scope

One example per operation is not enough when the shapes differ. Include the happy path, the most common client error, and the failure a client must retry. Keep each example complete enough to paste and run: base URL, auth, content type, body and the expected status plus response. Show the error body in the API's documented error format so the reader learns to parse it. Prefer stable, obviously fake identifiers over real-looking ones.

## Correctness, security and operations

- **Correctness.** Every endpoint, parameter, field, status code and default must trace to the contract or an observed response. Mark version-dependent statements. Do not describe intended behavior as shipped behavior.
- **Examples.** An example that cannot run is a defect. Execute it against a sandbox or validate it against the schema; otherwise label it unverified and open a gap.
- **Security.** Use placeholders such as `$API_TOKEN` and explain where the real value comes from. Never publish real keys, tokens, cookies, customer identifiers or internal hostnames. If a secret is already published, report it for rotation; deleting text is not enough.
- **Error text.** Document what the client can act on. Do not expose stack traces, SQL, internal paths or upstream details in examples or error prose.
- **Compatibility.** Tie claims to SemVer and the changelog. A breaking change needs a major version, a migration guide and a deprecation window.
- **Generated docs.** Never hand-edit a generated region; fix the source and regenerate. A generator version change is a docs change that needs review.
- **Accessibility and style.** Real headings, meaningful link text, tables with header rows, code blocks with a language, and no meaning carried by color alone.
- **Maintainability.** Keep one canonical explanation per fact and link to it. Do not duplicate volatile details such as limits, defaults or schema fields across pages; they drift independently.
- **Versioning.** State the version scheme and compatibility promise where the reader chooses a version, and link the changelog instead of copying it.
- **Support.** Every error catalog ends with a support path: what to include in a request for help, and what never to include.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Prose disagrees with the spec | Treat the spec as source; fix prose or the spec, then add a validation that catches the drift |
| Examples omit auth or error handling | Add the auth header and one success plus one failure example per operation |
| Generated reference is unreadable | Improve the source description, examples and tags; do not patch generated output |
| Deprecation notice has no date or replacement | Add deprecation date, sunset date, replacement and migration link |
| Error catalog lists status codes only | Add problem type, cause, retryability and client action |
| Pagination or rate limits undocumented | Document cursor semantics, limits, backoff and retry guidance |
| Spec linter fails and is bypassed | Fix the spec or record an explicit, owned exception; never claim a pass |
| Real credentials in samples | Remove, replace with placeholders, report exposure and rotate |
| Docs and SDK disagree | Name both versions, decide which is authoritative, and file the mismatch |

If a claim cannot be verified, say so and report it as a gap. If the API behavior is ambiguous, stop and ask the API owner rather than documenting a guess.

## Verification and completion criteria

Run the checks that apply and report exact commands and results. Never claim a check you did not run.

- The OpenAPI or schema document validates and lints clean against the project's configured ruleset.
- Every code example was executed against a sandbox, or is explicitly marked unverified with a gap owner.
- Every documented status code appears in the contract, and every response in the contract appears in the docs.
- Auth, pagination, rate limits, idempotency and error recovery each have a dedicated section.
- Deprecation and compatibility statements name versions and dates.
- Markdown lint and link check pass; local anchors resolve.
- A secret scan finds no credentials or customer data in examples.
- The reader test passes: a representative client developer makes a call and handles an error without asking the author.

Completion is measurable: the examples run, the contract and docs agree, and remaining gaps are listed with owners.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `technical-documentation` — the family entry point for audience, evidence and document-type selection; load it when the API doc is part of a broader docs task.
- `technical-documentation-research` — load when the answer depends on external API behavior, version changes or advisories.
- `technical-documentation-documentation-maintenance` — load when existing API docs drift, deprecations accumulate or ownership is unclear.
- `technical-documentation-runbooks` — load when the API needs an operational procedure for incidents and recovery.
- `authentication-authorization` — load when the auth model itself must be designed or reviewed, not only documented.
- `security-secrets` — load when credentials, rotation or exposure are part of the task.
- `project-discovery-compatibility` or `project-discovery` — load when supported versions and migration evidence must be established.
- `software-engineering-code-review` — load when the deliverable is a review of API changes and their docs together.

## External recommendations

None. API documentation quality depends on contract accuracy, executable examples and client-usable errors, not on another skill. If the host offers a documentation co-authoring skill, it may assist drafting, but the contract and validation rules here remain authoritative.

## Sources

- OpenAPI Specification, https://spec.openapis.org/oas/ , checked 2026-12-08. Latest listed: 3.2.1; 3.1 line at 3.1.2; 3.0 line at 3.0.4.
- JSON Schema, https://json-schema.org/ and specification https://json-schema.org/specification , checked 2026-12-08. Current specification version: 2020-12.
- Diátaxis, https://diataxis.fr/ , checked 2026-12-08, for the tutorial/how-to/reference/explanation split.
- Keep a Changelog 1.1.0, https://keepachangelog.com/en/1.1.0/ , checked 2026-12-08.
- Semantic Versioning 2.0.0, https://semver.org/spec/v2.0.0.html , checked 2026-12-08.
- RFC 9457, Problem Details for HTTP APIs, https://www.rfc-editor.org/rfc/rfc9457.html , July 2023, checked 2026-12-08.
- RFC 9745, The Deprecation HTTP Response Header Field, https://www.rfc-editor.org/rfc/rfc9745.html , March 2025, checked 2026-12-08.
- RFC 8594, The Sunset HTTP Header Field, https://www.rfc-editor.org/info/rfc8594 , May 2019, cited by RFC 9745, checked 2026-12-08.
- Write the Docs, https://www.writethedocs.org/ , checked 2026-12-08, for documentation community practice.

## Reference map

- `references/structure.md` — load when deciding page types and the shape of a reference entry, auth page or error catalog.
- `references/contracts.md` — load when working with OpenAPI/JSON Schema, versioning, compatibility, deprecation, changelog or generated documentation.
- `references/quality.md` — load before review or publication to check examples, security, links, accessibility and docs-as-code validation.
- `references/failure-modes.md` — load when docs and contract disagree, examples cannot run, or a deprecation is mishandled.
- `references/sources.md` — load when you need the source table with versions, dates and what each source supports.
