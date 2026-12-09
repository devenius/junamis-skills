# Failure modes

Load when a rule is suspected to be wrong or a leak has been reported. Each entry names the mechanism, the evidence to collect and the fix.

## Cross-tenant read through the Local API

**Mechanism.** Access is skipped by default in the Local API. A Server Component, seed, import or custom endpoint calls `payload.find` or `findByID` without `overrideAccess: false`.

**Evidence.** Grep every `payload.` call. Look for a `user` that is passed while `overrideAccess` remains true. Reproduce with a user from another tenant.

**Fix.** Pass `overrideAccess: false` and the authenticated user. If the call is genuinely privileged, isolate it in a named server helper, document why, and never expose it as a request-driven route.

## List filtered, detail leaked

**Mechanism.** `read` returns a query for the list, but a different code path (a custom endpoint, `findByID` with a bypass, a GraphQL resolver, a relationship field) resolves the document another way.

**Evidence.** Request the same foreign ID through REST, GraphQL and the Local API. Compare bodies and status codes.

**Fix.** One shared access function for every operation. Return a constrained query from `read` and test direct-ID denial.

## Field leak through population

**Mechanism.** Field `read` access is applied to the root document but a related document is populated at depth and its restricted field appears in the response.

**Evidence.** Read a document with `depth: 1`/`2` and via GraphQL; diff the populated object against the direct read.

**Fix.** Apply field access on related collections too, reduce `depth`, or select only safe fields. Test the populated shape, not just the root.

## Tenant taken from the request

**Mechanism.** The server trusts `?tenant=`, a header or a body field when scoping queries.

**Evidence.** Change the parameter as a member of another tenant and observe data.

**Fix.** Derive tenant from the authenticated membership or a server-side host mapping; treat the client value only as a lookup key that is verified against membership.

## Admin access treated as data access

**Mechanism.** A user who can enter `/admin` is assumed to be allowed everywhere, or collection access is left at the default `Boolean(user)`.

**Evidence.** Log in as the lowest admin role and call each collection's API.

**Fix.** Separate `access.admin` from collection rules; give each role a matrix and negative tests.

## API key over-privilege or non-revocation

**Mechanism.** A key belongs to a super-admin, is shared by many services, or remains valid after the employee leaves because it is independent of the password.

**Evidence.** Inventory key owners and roles; check whether the key still works after account suspension.

**Fix.** One least-privilege user per integration, documented owner, rotation schedule, revoke on offboarding. Note that rotating `PAYLOAD_SECRET` invalidates every key at once.

## Unrevokable session

**Mechanism.** Stateless JWT with `useSessions: false`; a removed user stays valid until `tokenExpiration`.

**Evidence.** Remove a role, then reuse the old token.

**Fix.** Keep sessions on, shorten expiry, or add a user/session version check in a custom strategy.

## Crash during the Access operation

**Mechanism.** An access function dereferences `doc`, `id` or `data` that is undefined during the login permission pass.

**Evidence.** Log in as the affected role; inspect server logs.

**Fix.** Guard every optional argument and return a safe denial. Add a login test per role.

## Query constraint too broad

**Mechanism.** `read` returns `{ status: { equals: 'published' } }` without a subject condition, granting public access to all published rows.

**Evidence.** Call as anonymous and as a foreign tenant; compare with the intended matrix.

**Fix.** Compose the business condition with the subject scope, or return `false` for anonymous.

## Field write silently discarded

**Mechanism.** Field `update` returns false; Payload does not throw, it omits the field. The UI may still appear to save.

**Evidence.** Send a restricted field in an update and re-read the document.

**Fix.** Treat the silent discard as intended and surface it in the UI, or return an explicit validation error from a hook when the attempt must be visible.

## Unbounded or slow access query

**Mechanism.** Access queries join large relations or filter unindexed fields on every request.

**Evidence.** Measure list latency with a realistic tenant and role; inspect the query plan.

**Fix.** Index tenant and ownership fields; keep access functions free of per-document remote calls; cache only with tenant, subject, action and policy version in the key.

## Reporting a blocked investigation

If you cannot determine the policy owner, the deployed version or the tenant model, stop and report:

- what was observed and where;
- what could not be verified;
- which decision needs a human owner;
- what temporary tightening is safe (deny by default) and what it may break.

Never weaken a guard to make a test pass, and never claim a matrix cell passed unless it was exercised.
