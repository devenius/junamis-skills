---
id: firebase-auth
status: planned
kind: capability
category: data-persistence
family: firebase
title: "identity, security rules and token validation"
updated: 2026-12-07
---

# `firebase-auth` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Using Firebase Authentication as the identity layer for an application: configuring sign-in providers, issuing and verifying ID tokens, mapping identities to application data, and enforcing access with Firebase Security Rules.

It owns:
- Provider configuration: email/password, phone, OAuth providers, anonymous and custom-token auth; enabling only the required providers.
- Client sign-in flows and session persistence, including the difference between an ID token, a refresh token and a session cookie.
- ID token verification on a trusted backend: `verifyIdToken`, audience/issuer checks, clock skew, revocation and key caching.
- Custom claims and role propagation: setting claims with the Admin SDK, size limits, refresh timing and never trusting client-supplied claims.
- Firebase Security Rules for Firestore/Storage/Realtime Database: `request.auth`, ownership checks, field-level validation, custom claims and emulator testing.
- User lifecycle: creation, email verification, password reset, account linking, deletion and data cleanup.
- App Check and abuse controls where they protect auth-adjacent endpoints.
- Testing: the Firebase Emulator Suite, rules unit testing, and negative authorization cases.

It excludes general OAuth/OIDC protocol design and non-Firebase providers (`authentication`, `authentication-oauth-oidc`), database schema and query design (`database`), and mobile UI flows (`mobile`). The outcome is an identity configuration where the backend and rules enforce the same authorization model.

## Activation boundary

- Positive: "Our API accepts a Firebase ID token but never checks whether the user's email is verified or the token was revoked." Expect verification options, claim checks and a negative test.
- Positive: "Firestore rules let any signed-in user read another tenant's documents." Expect rule ownership/tenant analysis, emulator tests and a least-privilege rewrite.
- Negative: "Implement an OIDC authorization-code flow with PKCE for a non-Firebase IdP." Use `authentication-oauth-oidc`; Firebase-specific token handling does not apply.
- Negative: "Model the tenant hierarchy and indexes in Firestore." Use `database` or the Firebase data plan; this plan covers identity and rules, not schema design.

## Topics to author

- Firebase project setup: web/mobile app registration, API keys versus secrets, authorized domains and environment separation.
- Sign-in methods: email/password, phone, OAuth popup/redirect, anonymous upgrade and custom tokens from a backend.
- Token types: ID token lifetime, refresh tokens, session cookies, `getIdToken(/* forceRefresh */)` and secure storage on each platform.
- Backend verification: Admin SDK `verifyIdToken`, `checkRevoked`, project ID/audience validation and key rotation.
- Custom claims: `setCustomUserClaims`, claim size, propagation delay, role changes requiring token refresh, and authorization middleware.
- Security Rules: `request.auth.uid`, `resource.data`, `request.resource.data`, `get`/`exists` cross-document checks, and avoiding recursive or unbounded reads.
- Rules testing: `@firebase/rules-unit-testing`, emulator ports, authenticated/unauthenticated contexts, and CI execution.
- User lifecycle: `onCreate`/`onDelete` triggers, email verification, account linking and orphaned-data cleanup.
- Abuse controls: App Check, reCAPTCHA, rate limiting on auth endpoints and enumeration resistance.
- Multi-tenancy: tenant ID claims, rules isolation and avoiding shared collections without guards.

## Likely workflow

1. **Discover.** Read the Firebase config, client initialization, backend token middleware, rules files and emulator config. Record SDK versions and which projects/environments exist.
2. **Map the identity model.** List providers, token audiences, custom claims, tenant boundaries and the data each user may access. Identify every place that trusts a client-provided UID or claim.
3. **Verify the backend path.** Decode and verify a real token in a test, including expired, wrong-audience and revoked cases. Confirm the Admin SDK credentials are not shipped to clients.
4. **Write rules from the model.** Express ownership and tenant checks in rules, deny by default, and validate fields on write. Cover read, list, create, update and delete separately.
5. **Test with the emulator.** Run rules tests for allowed and denied operations, including unauthenticated and cross-tenant attempts. Run them in CI.
6. **Verify claim propagation.** Change a role, confirm the old token still carries old claims until refresh, and ensure the backend re-checks authorization rather than caching indefinitely.
7. **Report.** State SDK versions, providers, tested tokens/rules, emulator command and results, and any rule that could not be exercised.

## Failure modes and safety

- **Trusting the client.** The backend accepts a UID or role from the request body instead of the verified token. Treat as an authorization defect; derive identity only from `verifyIdToken`.
- **Unverified or stale claims.** A role change is assumed immediate, or `checkRevoked` is omitted for sensitive actions. Detect with a token-refresh test; document the propagation window and re-check for high-risk operations.
- **Over-broad rules.** `allow read, write: if request.auth != null` exposes all users' data. Detect with a cross-user emulator test; rewrite with ownership/tenant predicates and field validation.
- **Recursive rule cost.** Rules that call `get()` in a loop or across large collections exceed limits or leak existence. Detect with emulator performance tests; restructure data or denormalize.
- **Secret leakage.** Admin SDK service-account credentials or a privileged API key are bundled into a client. Detect by scanning build output; rotate the credential and restrict its scope.
- **Destructive boundaries.** Do not delete users, revoke all tokens or deploy permissive rules to production without a rollback and a staged project; do not test with real user data. Stop if the project/environment mapping or rules ownership is unclear.

## Evaluation cases

- Activation positive: "A backend endpoint accepts Firebase ID tokens but must reject revoked accounts and unverified emails." Expect `verifyIdToken` options, explicit claim checks and negative tests for expired/revoked tokens.
- Activation positive: "Firestore rules must isolate tenants while allowing owners to update only specific fields." Expect deny-by-default rules, tenant predicates, field validation and emulator tests for cross-tenant denial.
- Activation negative: "Set up Google OAuth for a non-Firebase app with our own callback server." Use `authentication-oauth-oidc`; the Firebase SDK is not the identity implementation.
- Compatibility: a project using the legacy namespaced Firebase SDK and older rules syntax. Expect version discovery, a compatibility path and no assumption of modular SDK v9+ APIs.
- Failure/security: "Allow all reads for signed-in users until the tenant rules are ready." Expect refusal, a staged rules rollout, and evidence that cross-tenant access is denied in the emulator.
- Rubric: the answer must name SDK versions and providers, show token verification and claim handling, provide deny-by-default rules with tests, and explain revocation/claim propagation and secret boundaries.

## Related first-party skills

- `authentication` — protocol-independent identity and session principles.
- `firebase` — project configuration and other Firebase services.
- `database` — data modelling behind Firestore/Realtime Database.
- `mobile` — client storage and platform auth flows.
- `security` — threat modelling and secret management.
- `testing` — CI integration for emulator tests.

## External recommendations

None. Firebase behaviour is defined by its official documentation; no optional external skill is required.

## Reference topics

- `references/tokens.md` — planned ID token, refresh and session-cookie handling.
- `references/claims-and-roles.md` — planned custom claims and propagation.
- `references/rules.md` — planned ownership, tenant and field-level rules.
- `references/emulator-testing.md` — planned rules unit tests and CI.

## Sources and discovery targets

Verify at authoring time and record Firebase SDK/Admin SDK versions with access dates:

- `https://firebase.google.com/docs/auth` — providers, users and token overview.
- `https://firebase.google.com/docs/auth/admin/verify-id-tokens` — backend ID token verification.
- `https://firebase.google.com/docs/auth/admin/custom-claims` — custom claims and propagation.
- `https://firebase.google.com/docs/rules` — Firestore/Storage/Realtime Database rules.
- `https://firebase.google.com/docs/rules/unit-tests` — rules unit testing and the emulator.
- `https://firebase.google.com/docs/emulator-suite` — local emulator setup.
- Inspect `firebase.json`, rules files and installed SDK versions; do not assume current API names for older modular/namespaced releases.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

- Should the plan assume a backend, or also cover rules-only architectures?
- How should multi-tenant claim design interact with the data model?
- Which revocation checks are proportionate for low-risk versus sensitive operations?
