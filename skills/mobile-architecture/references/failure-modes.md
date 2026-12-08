# Failure modes

Navigation and boundary defects, with diagnosis and recovery.

## Duplicate destinations

- **Symptom:** the same screen is pushed several times from one notification or link tap.
- **Cause:** every delivery event navigates; no deduplication by route identity.
- **Diagnosis:** log each intent and the resulting stack.
- **Recovery:** consume the event once; compare route identity (path + params), not object identity.

## Back-stack leaks

- **Symptom:** back from home returns to login or checkout after logout.
- **Cause:** push instead of replace/reset at auth transitions.
- **Diagnosis:** print the stack after login, logout and role change.
- **Recovery:** reset the stack on auth change; clear cached screens.

## Deep-link loops

- **Symptom:** a link bounces between login and a protected screen.
- **Cause:** the return path is not preserved, or it is preserved but rejected after login.
- **Diagnosis:** trace the link → login → redirect sequence.
- **Recovery:** store a validated return path, redirect once, and fall back to home on invalid input.

## Path collisions

- **Symptom:** a specific URL opens a wildcard or wrong tab.
- **Cause:** route order or overlapping patterns.
- **Diagnosis:** run the full link matrix, including trailing slashes and query strings.
- **Recovery:** order specific before wildcard; assert each mapping in a test.

## Unauthorized restoration

- **Symptom:** after process death, a protected screen renders with an expired session.
- **Cause:** restored route rendered before authorization re-check.
- **Diagnosis:** reproduce with an expired session; inspect render order.
- **Recovery:** gate rendering on the session; discard unsafe restored routes.

## Platform mismatch

- **Symptom:** iOS-style modal or back behavior on Android, or predictive back broken.
- **Cause:** one platform's pattern applied everywhere.
- **Diagnosis:** test the native gesture on both platforms.
- **Recovery:** follow platform convention or document a deliberate override and test both.

## Over-abstraction

- **Symptom:** a custom router or global navigation service makes lifecycle and testing opaque.
- **Cause:** solving a local problem with a framework on top of the framework.
- **Diagnosis:** count the indirection between a tap and the route change.
- **Recovery:** return to the native router; extract only genuinely shared concerns.

## State in params

- **Symptom:** large objects, functions or secrets in navigation state; crashes after restore.
- **Cause:** passing an entity instead of an ID.
- **Diagnosis:** inspect the serialized navigation state.
- **Recovery:** pass IDs; fetch from the owning cache; never put secrets in routes.

## Untrusted link executes an action

- **Symptom:** `app://admin?action=delete` performs a destructive action.
- **Cause:** the link handler trusts its input.
- **Diagnosis:** craft a malicious link in a test build.
- **Recovery:** validate scheme/host/path, require auth and confirmation, test the denied path.

## Unverified behavior

- **Symptom:** the report says back or a link works, but no device was used.
- **Recovery:** mark it unverified with the missing matrix cell; do not present a guess as evidence.

## Reporting template

For each: platform, device/OS/build, entry point (link, push, tap), expected vs observed stack, evidence, fix status, and untested cells.
