# API documentation failure modes

## When to load this reference

Load when documentation and the API contract disagree, an example cannot run, a deprecation is unclear, or a review found a recurring defect.

## Contract drift

**Symptom:** prose lists a parameter the API removed, or omits a new status code.

**Cause:** the reference was hand-maintained while the contract changed.

**Recovery:** diff prose against the contract at the current revision; fix the drift; add a CI check that regenerates or compares the documented surface. Record the contract revision in the page.

## Unrunnable examples

**Symptom:** a reader copies an example and gets 401, 400 or a connection error.

**Cause:** missing auth, stale host, wrong content type, placeholder that looks real, or an unstated prerequisite.

**Recovery:** run the example yourself in a sandbox; add auth and headers; replace fake-but-plausible IDs with clearly fictional ones; show the expected response. If it cannot run, label it unverified and open a gap with an owner.

## Auth documented as a header only

**Symptom:** readers know to send `Authorization` but not how to obtain, refresh or scope a token.

**Recovery:** document the full flow, scope table, lifetime, refresh, revocation, and 401 versus 403 behavior. Defer auth design to the authorization skill rather than inventing it.

## Error catalog that stops at status codes

**Symptom:** "404 Not found" with no cause or action.

**Recovery:** add problem type or code, the conditions that produce it, whether it is retryable, what the client should do, and where to get support. Include a real error body.

## Deprecation without a path

**Symptom:** a field is marked deprecated with no replacement, date or migration guide.

**Recovery:** add replacement, deprecation date, sunset date, migration steps, and the header or changelog entry that announces it. Do not remove before sunset without an incident note.

## Generated output edited by hand

**Symptom:** the next regeneration overwrites a careful fix.

**Recovery:** move the fix into the source description, example, tag or schema; regenerate; add a freshness check. Record the generator version.

## Version confusion

**Symptom:** one page mixes behavior from several API versions.

**Recovery:** split by version or state the supported range once, clearly, at the top. Label version-dependent statements. Check the changelog for behavior changes.

## Secret leakage

**Symptom:** a real token, cookie or customer identifier appears in an example or pasted response.

**Recovery:** remove it, replace with an obvious placeholder, report the exposure, rotate the credential, and treat history cleanup as a separate approved action. Do not merely delete the line and move on.

## Unreadable generated reference

**Symptom:** correct but unusable: no summaries, walls of schema, no examples.

**Recovery:** improve source-level summaries, examples, tags and grouping. Add a hand-written quickstart and concepts page. Do not fork the generated output.

## Reporting blocked work

If the contract cannot be validated, the sandbox is unavailable, or the API owner cannot confirm behavior, stop and report: what was attempted, the exact error, what is unverified, and who can unblock it. A blocked report is better than confident but wrong documentation.
