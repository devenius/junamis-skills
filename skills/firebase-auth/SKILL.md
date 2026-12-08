---
name: firebase-auth
description: Design and review Firebase Authentication identity, token and rules behavior. Use when configuring sign-in providers, handling ID and refresh tokens or session cookies, verifying tokens with the Admin SDK, setting custom claims and roles, isolating tenants in security rules, or testing auth and rule behavior in the emulator.
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: firebase
  category: data-persistence
  kind: capability
---

# Firebase Authentication and authorization

## Purpose and activation

Use this skill when Firebase Authentication is the identity layer and the
question is who the user is, what the token asserts, or what the rules allow.
It activates for provider configuration, token verification, custom claims,
session handling, user lifecycle and the auth side of Firestore, Storage or
Realtime Database rules.

The outcome is one authorization model enforced identically by the backend and
by security rules, with a tested negative path.

## When not to use

- General OAuth/OIDC protocol design or a non-Firebase identity provider:
  `authentication-oauth-oidc`, `authentication`.
- Project setup, SDK initialisation, emulator installation or deploy targets:
  `firebase`.
- Document schema, indexes, offline cache or query design: `firebase-persistence`
  or `database`.
- Production monitoring, quotas or billing: `firebase-operations`.
- Native sign-in UI: `mobile*`, `expo*`, `react-native*`.

## Project discovery

1. Read `firebase.json`, `.firebaserc`, the client init code and the backend
   token middleware. Record the project ids per environment.
2. From the lock file record the web SDK (`firebase` 13.4.0 at the 2026-12-08
   check) and the Admin SDK (`firebase-admin` 14.6.0) versions. Older projects
   may still be on the namespaced web API or an older Admin SDK; detect before
   advising.
3. List enabled providers in the console or via the Admin SDK, and note which
   are actually used by clients.
4. Read the rules files and list every place that trusts a client-supplied uid,
   role, tenant or email.
5. Establish the data each user may access and the tenant boundary, then the
   acceptance criteria (a denied cross-user read, a revoked token rejected, a
   field-level write rejected).

## Workflow

1. **Map the identity model.** Providers, audiences (project id), claim names,
   tenant boundaries, session lifetime and the sensitive operations that need
   stronger checks.
2. **Configure the minimum providers.** Enable only what the product uses.
   Use custom tokens from a trusted backend only when an external identity
   system must be bridged. Anonymous accounts should be upgradeable, not
   orphaned.
3. **Separate token types.** An ID token is a short-lived JWT used to prove
   identity; a refresh token obtains new ID tokens; a session cookie is a
   server-managed form for web sessions. Do not treat any of them as a
   long-lived authorization grant.
4. **Verify on the backend.** Use the Admin SDK `verifyIdToken(idToken)`, which
   checks signature, expiry, audience and issuer, then read `uid` and claims
   from the result. Never take uid or role from the request body.
5. **Decide revocation policy.** `verifyIdToken(token, true)` performs a
   backend revocation check for sensitive operations. It costs a network round
   trip; use it where account disable, password reset or token theft matters.
6. **Use custom claims for access control only.** Set them with the Admin SDK
   `setCustomUserClaims(uid, claims)`, keep the payload small (the documented
   limit is 1000 bytes), and treat them as stale until the token refreshes.
7. **Write rules from the same model.** Deny by default, scope `match` to the
   data path, compare `request.auth.uid` to the owner, check tenant claims,
   validate `request.resource.data`, and handle read, list, create, update and
   delete separately.
8. **Test allowed and denied paths.** Use `@firebase/rules-unit-testing`
   (6.0.0 at the check) with authenticated and unauthenticated contexts,
   including cross-tenant attempts. Run the backend negative tests for
   expired, wrong-audience and revoked tokens.
9. **Handle lifecycle.** Email verification, password reset, account linking,
   deletion and cleanup of orphaned data. Auth triggers should be idempotent.

## Correctness, security and operations

- **ID token lifetime.** Firebase ID tokens last one hour; refresh tokens are
  exchanged for new ones and expire on user deletion, disablement or a major
  account change such as a password or email update. Clients should call
  `getIdToken(true)` only when fresh claims are required.
- **Custom claim propagation.** New claims appear on the next sign-in, the next
  refresh after expiry, or a forced refresh. A role change is not instant;
  document the window and re-check high-risk operations server-side.
- **Claims are not trusted input.** Read them only from a verified token.
  Client-side claim display is UI, never authorization.
- **Rules cost.** Each `get()`, `exists()` or `getAfter()` counts against the
  limits: 10 document access calls for a single-document or query request and
  20 for multi-document reads, transactions and batches. Avoid recursive or
  unbounded lookups; denormalize or restructure data instead.
- **Secrets.** Admin SDK service-account credentials stay server-side. The
  Firebase web API key is an identifier, not a secret.
- **Abuse controls.** App Check and reCAPTCHA protect auth-adjacent endpoints;
  rate-limit and avoid account-enumeration messages on your own backend.
- **Multi-tenancy.** Prefer an explicit tenant claim or tenant-scoped
  collection and enforce it in rules. Never share a collection without a guard.
- **Destructive actions.** Deleting users, revoking all tokens or deploying
  permissive rules requires a staged project, a rollback copy and approval.

## Failure modes and recovery

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| Backend accepts a forged uid | Identity read from body or header | Code review, negative test | Derive identity only from `verifyIdToken` |
| Role change has no effect | Old token cached | Token-refresh test | Force refresh or wait for expiry; re-check server-side |
| Any signed-in user reads all data | Over-broad rules | Cross-user emulator test | Ownership/tenant predicates, deny by default |
| Rules time out or deny unexpectedly | Too many `get()` calls | Count access calls in tests | Restructure data, cache fields in the document |
| Disabled user still acts | No revocation check | Revoked-token test | `checkRevoked` for sensitive routes |
| Service account in client bundle | Admin SDK imported client-side | Build artifact scan | Rotate key, remove, inject server-side |

Do not test with real user data, and do not deploy permissive rules "until the
real rules are ready". Report unexercised rules honestly rather than claiming
coverage.

## Verification and completion criteria

- Backend tests reject missing, malformed, expired, wrong-audience and revoked
  tokens, and accept a valid one.
- Rules tests assert owner success plus cross-user, cross-tenant and
  unauthenticated denial for each relevant operation.
- `pnpm validate:evaluations`-style shape checks and frontmatter validation
  pass for any authored artifacts.
- Custom claim change is observed after refresh and documented.
- No privileged credential appears in a client build.
- Every referenced `references/` file exists.

Complete when the provider list, SDK versions, claim model, rules and test
evidence are named, and the revocation/claim propagation window is stated.

## Related first-party skills

- `firebase` - project, SDK and emulator configuration.
- `firebase-persistence` - data model and indexes that rules depend on.
- `firebase-operations` - emulator CI, deployment and monitoring.
- `authentication`, `authentication-authorization`,
  `authentication-sessions` - protocol-independent principles.
- `database-security` - general data-access threat modelling.
- `testing` - CI integration for emulator tests.
- `mobile`, `mobile-security` - client storage and platform flows.

## External recommendations

None. Firebase Auth behavior is defined by the official documentation and SDKs,
so no optional external skill applies.

## Sources

Checked 2026-12-08: Firebase Auth documentation for ID token verification,
custom claims and session management; Firestore security rules and rules unit
testing; npm metadata for `firebase` 13.4.0, `firebase-admin` 14.6.0 and
`@firebase/rules-unit-testing` 6.0.0. Exact URLs are in `references/sources.md`.

## Reference map

- `references/tokens.md` - ID, refresh and session cookie lifecycle, backend
  verification. Load for token handling or middleware review.
- `references/claims-and-roles.md` - custom claims, propagation, claim design.
  Load when roles or tenant claims are involved.
- `references/rules.md` - Firestore/Storage/Realtime Database rule patterns.
  Load when authorizing data access.
- `references/emulator-testing.md` - rules unit tests and CI. Load when writing
  or reviewing auth tests.
- `references/sources.md` - versions, URLs and check dates.
