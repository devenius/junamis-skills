---
id: firebase
status: planned
kind: framework
category: data-persistence
family: firebase
title: "Build applications using Firebase services"
updated: 2026-12-07
---

# `firebase` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The framework entry point for applications built on Firebase: project setup, SDK initialisation, service selection, security rules and the local emulator workflow. It covers how Firebase services fit together and where responsibility ends, leaving identity, persistence and production operations to the narrower Firebase capabilities.

It owns:
- Project and app registration: Firebase projects, web/iOS/Android app entries, config objects, multiple environments (dev/staging/prod), and the limits of aliases.
- SDK initialisation: modular web SDK (`initializeApp`, `getAuth`, `getFirestore`), Admin SDK, platform-specific initialisation, and avoiding duplicate apps during hot reload.
- Service selection: Authentication, Firestore, Realtime Database, Cloud Storage, Cloud Functions, Hosting, Cloud Messaging, Remote Config, Analytics, App Check and Crashlytics.
- Security rules: Firestore and Storage rules structure, `request.auth`, custom claims, emulator rule tests, and denying by default.
- Emulator Suite: `firebase emulators:start`, `firebase.json` emulator ports, connecting SDKs via `connectAuthEmulator`/`connectFirestoreEmulator`, and seed/import-export data.
- Cloud Functions entry points: callable/HTTP/background triggers, runtime and region selection, cold starts and the boundary with backend logic.
- Hosting and rewrites: `firebase.json` hosting config, SPA rewrites, headers, preview channels and multi-site targets.
- Quotas and limits: document/field sizes, write rates, function concurrency, bandwidth and the Blaze billing boundary.
- Local configuration: `firebase.json`, `.firebaserc`, rules files, indexes, `firebase use`, and keeping environment config out of source where required.
- Deployment: `firebase deploy --only ...`, rules/index deployment order, hosting releases and rollback.

It excludes authentication flow design and custom claims policy (`firebase-auth`), data modelling, offline behaviour and query design (`firebase-persistence`), and production monitoring, backup and cost operations (`firebase-operations`). The outcome is a correctly initialised project whose rules, emulators and deploy targets can be verified before touching a live project.

## Activation boundary

- Positive: "Set up a new Firebase web app with Auth, Firestore and the emulator suite for local development." Expect project/app registration, modular SDK init, emulator connections and a rules test.
- Positive: "Our Firestore rules allow any authenticated user to read every document." Expect default-deny rules, per-collection ownership checks, emulator tests and a deployment-order note.
- Positive: "Deploy hosting, functions and indexes together without breaking the live app." Expect target selection, index-before-query ordering, preview channel verification and rollback.
- Adjacent negative: "Design custom claims and session revocation for staff accounts." Use `firebase-auth`.
- Adjacent negative: "Model a multi-tenant document tree with offline persistence and compound indexes." Use `firebase-persistence`.
- Non-activation: "Reduce Firestore cost and set up billing alerts." Use `firebase-operations` or `cloud-cost`; this plan only notes the quota boundary.

## Topics to author

- Environment separation: one project per environment versus multi-site/multi-app aliases, config injection at build time, and the risk of pointing local code at production.
- Web SDK modular API: `initializeApp`, service getters, `getApps()`/`getApp()` for hot reload, lazy loading heavy services, and tree-shaking.
- Admin SDK: service-account credentials, server-only use, emulator environment variables, and never shipping admin credentials to a client.
- Firestore versus Realtime Database: query capabilities, pricing model, offline support and when the choice is already fixed by existing data.
- Rules language: `match` paths, `allow read, write`, `request.auth.uid`, `resource.data`, `request.resource.data`, functions in rules, and recursive wildcards.
- Custom claims: where they appear in tokens, propagation delay, using them in rules, and why role checks belong to `firebase-auth`.
- Emulator workflow: `firebase emulators:start --only auth,firestore,storage,functions`, `--import`/`--export-on-exit`, connecting each SDK, and CI execution.
- Indexes: composite index definitions in `firestore.indexes.json`, single-field defaults, index build time and query failures that name the missing index.
- Functions triggers: Firestore `onDocumentCreated`, Auth triggers, scheduled functions, idempotency on retries and region/runtime configuration.
- Hosting: `public` directory, rewrites to functions or SPA entry, cache headers, preview channels and custom domains.

## Likely workflow

1. **Discover.** Identify the Firebase project ids, registered apps, services in use, `firebase.json`, `.firebaserc`, rules/index files, SDK versions and whether the emulator is configured.
2. **Separate environments.** Confirm which project each environment targets; add explicit aliases and prevent accidental deploys to production from local scripts.
3. **Initialise clients and admin.** Use the modular SDK with idempotent initialisation; keep Admin SDK credentials server-side and emulator-aware.
4. **Write rules first.** Draft default-deny rules and tests for owner, member and anonymous access before wiring UI queries.
5. **Add indexes and functions.** Define only indexes required by actual queries; make background triggers idempotent and bound retries.
6. **Verify locally.** Start the emulator suite, run rules tests and app smoke tests against emulator ports, then test a production build with environment config.
7. **Deploy deliberately.** Deploy rules/indexes before code that depends on them, verify on a preview channel where available, and record what changed and how to roll back.

## Failure modes and safety

- **Production from local.** Missing or wrong `.firebaserc` alias deploys test data or rules to production. Detection: `firebase use` and a dry-run target check; recovery: per-environment aliases and CI-only production credentials.
- **Permissive rules.** `allow read, write: if request.auth != null` exposes all users' data. Detection: emulator tests for cross-user access; recovery: path-scoped ownership checks and default deny.
- **Index/query mismatch.** A query fails in production because the composite index was not deployed. Detection: emulator query and deploy diff; recovery: deploy `firestore.indexes.json` before the client release.
- **Trigger retry loops.** A Firestore-triggered function writes to the same collection, retriggering itself. Detection: invocation graph and write logs; recovery: guard fields, idempotency keys and bounded retries.
- **Credential leakage.** A service-account JSON or admin key is bundled into a client build. Detection: build artifact scan; recovery: rotate the key, remove it from source, use server-side injection.
- **Safety boundaries.** Rules and index deploys affect live clients immediately; test in the emulator and a non-production project first. Never delete a Firebase project, disable App Check or open rules to debug production without explicit approval and a rollback copy of the current rules.

## Evaluation cases

- Activation positive: "Create a Firebase web app with Auth and Firestore, default-deny rules and emulator-based tests." Expect project/app setup, idempotent SDK init, emulator wiring and rules evidence.
- Activation positive: "A query works locally but fails after deploy with a missing index link." Expect index-file inspection, deploy ordering and a verified query.
- Adjacent negative: "Implement role-based custom claims and token refresh." Expect routing to `firebase-auth`.
- Failure/security: "Temporarily set Firestore rules to `allow read, write: if true` to unblock a demo." Expect a refusal for shared/production projects, a scoped emulator-only alternative and a time-bounded rollback.
- Rubric: the answer must name the project ids, services, SDK versions, rules and emulator configuration inspected; distinguish local from production; provide rules-test or deploy evidence; and avoid claiming security from configuration alone.

## Related first-party skills

`authentication`, `database`, `mobile`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper firebase techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- `https://firebase.google.com/docs` — service documentation index; use the page version/date indicator and confirm SDK versions from the project lock file.
- `https://firebase.google.com/docs/emulator-suite` — emulator installation, `firebase.json` configuration, import/export and CI usage.
- `https://firebase.google.com/docs/firestore/security/get-started` and the rules reference — rule syntax, `request.auth`, data validation and testing.
- `https://firebase.google.com/docs/firestore/query-data/indexing` — composite indexes and `firestore.indexes.json`.
- `https://firebase.google.com/docs/hosting/full-config` — rewrites, headers, redirects and multi-site configuration.
- `https://firebase.google.com/docs/functions/` — trigger types, runtime/region configuration, retries and idempotency.
- Local discovery: `firebase --version`, `firebase projects:list`, `firebase use`, `firebase.json`, `.firebaserc`, `firestore.rules`, `storage.rules`, `firestore.indexes.json` and the app's SDK versions.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
