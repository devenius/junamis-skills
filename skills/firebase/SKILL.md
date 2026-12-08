---
name: firebase
description: Set up, configure and connect a Firebase project for application development. Use when registering apps, initializing the modular web SDK or Admin SDK, choosing Firebase products, separating environments, wiring the Emulator Suite, or writing and testing Firestore and Storage security rules at the project level.
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: firebase
  category: data-persistence
  kind: framework
---

# Firebase project foundation

## Purpose and activation

Use this skill to establish a correct, environment-aware Firebase baseline
before identity, data or production concerns are delegated. It activates when
the task is broad ("set up Firebase", "add Firebase to this app", "our rules are
too open") or when the technology is named but the capability is not yet known.

It owns project and app registration, SDK initialisation, product selection,
the Emulator Suite, project-level security rules, hosting/function wiring,
quotas as a boundary, and deployment order. It does not own the deep design of
authentication, persistence or production operations.

## When not to use

- Provider, token, claim or session design: use `firebase-auth`.
- Firestore or Realtime Database modelling, indexes, offline cache, atomic
  writes: use `firebase-persistence`.
- Emulator CI, hosting/function release, quotas, billing, monitoring, rollback:
  use `firebase-operations`.
- Generic OAuth/OIDC protocol design: use `authentication-oauth-oidc` or
  `authentication-authorization`.
- Mobile UI or native project setup: use `mobile*`, `expo*` or `react-native*`.

## Project discovery

Before proposing changes, establish:

1. **Project mapping.** Run `firebase projects:list` and `firebase use`; read
   `.firebaserc`. Record which project id each alias (dev, staging, prod)
   targets. A wrong alias is the most common way local work reaches production.
2. **Apps and services.** List registered web, Android and iOS apps in the
   project, then read `firebase.json` for hosting, functions, emulators and
   rules/index file paths. Note every product actually in use.
3. **SDK surface.** Read `package.json` and the lock file for the `firebase`,
   `firebase-admin` and `firebase-functions` versions. Do not assume the
   installed major matches current documentation; the modular API starts at
   web SDK v9 and the current package line is v13.
4. **Rules and indexes.** Open `firestore.rules`, `storage.rules`,
   `database.rules.json` and `firestore.indexes.json`. Record the current
   access model before changing it.
5. **Environment and build.** Find how config is injected (build-time env,
   runtime fetch, platform plist/json files) and whether local code can point
   at production.
6. **Acceptance criteria.** Agree on what "working" means: an emulator rules
   test, a smoke test against emulator ports, a preview-channel check, or a
   named deployed query.

## Workflow

1. **Separate environments first.** Confirm or add explicit project aliases.
   Keep production credentials out of developer machines and CI branches that
   do not deploy. Never let a default alias silently mean production.
2. **Register only the apps you need.** One app entry per platform per
   environment. Treat the config object as public identifiers, not secrets;
   the security boundary is rules plus App Check, not a hidden API key.
3. **Initialise idempotently.** For the web modular API, call
   `initializeApp(config)` once and reuse service getters such as `getAuth()`
   and `getFirestore()`. Guard hot reload with `getApps()`/`getApp()` rather
   than initialising a second default app. Lazy-load heavy services.
4. **Keep the Admin SDK server-side.** Initialise with application default
   credentials or a service account from the server environment. Never bundle
   a service-account JSON or privileged key into a client build.
5. **Map services to owners.** Auth -> `firebase-auth`; Firestore/Realtime
   Database -> `firebase-persistence`; Hosting, Functions, emulators, quotas ->
   `firebase-operations`; Storage rules -> this skill plus `object-storage`
   when object layout or delivery matters.
6. **Write rules before UI.** Start from deny-by-default, scope `match` paths
   to the data model, express ownership with `request.auth.uid`, and validate
   writes with `request.resource.data`. Version 2 rules
   (`rules_version = '2';`) are required for collection group queries.
7. **Wire the Emulator Suite.** Configure ports in `firebase.json`, start with
   `firebase emulators:start --only auth,firestore,storage,functions`, and
   connect each client SDK to its emulator (for example
   `connectAuthEmulator`, `connectFirestoreEmulator`). Use
   `--import`/`--export-on-exit` for repeatable seed data.
8. **Add indexes and functions deliberately.** Define only indexes real
   queries need; a missing composite index surfaces as a query error with a
   console link. Make background triggers idempotent and bounded.
9. **Verify locally, then deploy in order.** Rules and indexes that new client
   code depends on go first. Prefer a preview channel or a non-production
   project. Record what changed and how to roll back.

## Correctness, security and operations

- **Rules are the authorization boundary.** `request.auth != null` is not an
  authorization model; it grants every signed-in user the same access. Scope
  by uid, tenant or role and validate fields on write.
- **Client config is not secret.** Firebase web config identifies a project.
  Do not treat it as a credential, and do not hide it as a security measure.
- **Server SDKs bypass rules.** Admin SDK and server client libraries
  authenticate through IAM, so rules tests must use client SDKs.
- **Environment isolation.** One project per environment is the clearest
  model. Aliases and multi-site targets are convenient but easy to
  mis-target; verify the alias before every deploy.
- **Quota boundary (version-dependent, checked 2026-12-08).** Firestore free
  quota is 1 GiB stored, 50,000 reads, 20,000 writes and 20,000 deletes per day,
  with 10 GiB/month outbound transfer. Limits include 1 MiB per document and
  10 MiB per API request. Cost and billing belong to `firebase-operations`.
- **Rules deployment is immediate.** Changes can take up to a minute to affect
  new queries and up to ten minutes to reach active listeners. Keep a copy of
  the previous rules for rollback.
- **App Check.** Enable it for products that support it, but never disable it
  to debug production without explicit approval.

## Failure modes and recovery

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| Test data appears in production | Wrong `.firebaserc` alias | `firebase use`, deploy dry run | Fix aliases, restore data/rules from backup |
| Every user can read everything | `if request.auth != null` | Cross-user emulator test | Deny by default; path-scoped ownership |
| Query fails only after deploy | Composite index missing | Error message + index file diff | Deploy indexes before client release |
| Function retries forever | Trigger writes to its own collection | Invocation graph, write logs | Guard fields, idempotency key, bounded retries |
| Admin key appears in bundle | Service account imported client-side | Build artifact scan | Rotate key, remove from source, server-side injection |
| Emulator app talks to production | SDK not connected to emulator | Log host/port at startup | Connect every SDK; assert emulator host in tests |

Never delete a Firebase project, disable App Check, or open rules to `true` in
a shared or production project to unblock work. Use the emulator, or stage a
time-bounded change with a rollback copy and explicit approval. Report blocked
work instead of guessing at project ownership.

## Verification and completion criteria

- `firebase use` shows the intended project for the current directory.
- `firebase emulators:start --only ...` starts the configured services.
- Rules unit tests cover allowed owner access and denied cross-user,
  cross-tenant and unauthenticated access.
- The app smoke test runs against emulator ports, not production.
- A production build is checked for embedded service-account material.
- `firebase deploy --only firestore` (rules/indexes) succeeds before the
  client release that needs them.
- Every referenced `references/` file exists.

A task is complete when the project mapping, services, SDK versions, rules and
emulator configuration are named, local evidence exists, and the remaining
production risk is stated. Configuration alone is not security evidence.

## Related first-party skills

- `firebase-auth`, `firebase-persistence`, `firebase-operations` - the family
  capabilities; load the one matching the narrow task.
- `authentication` - protocol-independent identity principles.
- `database` - data modelling theory behind Firestore choices.
- `mobile`, `expo`, `react-native` - platform project setup and UI.
- `object-storage` - Storage object layout, uploads and delivery.
- `security-secrets` - secret storage and rotation.

## External recommendations

None. Official Firebase documentation is the primary source; no optional
external skill applies to this task.

## Sources

Primary sources checked 2026-12-08: Firebase documentation for the Emulator
Suite, Firestore security rules, indexing and quotas; npm registry metadata for
`firebase` 13.4.0, `firebase-admin` 14.6.0, `firebase-tools` 15.38.1 and
`firebase-functions` 7.4.0. Exact URLs and caveats are in
`references/sources.md`.

## Reference map

- `references/project-setup.md` - environments, app registration, config and
  product map. Load when starting or auditing a project.
- `references/sdk-and-emulators.md` - modular web API, Admin SDK and Emulator
  Suite wiring. Load when initialising code or local development.
- `references/security-rules.md` - rule structure, request/resource data and
  testing. Load when writing or reviewing rules.
- `references/failure-modes.md` - diagnostics and recovery. Load when
  something is broken or before a risky deploy.
- `references/sources.md` - versions, URLs and check dates.
