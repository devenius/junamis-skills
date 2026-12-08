---
name: firebase-operations
description: Operate a Firebase project safely across local testing, deployment and production. Use when running the Emulator Suite or rules tests in CI, configuring Cloud Functions and Hosting, choosing deploy targets and order, handling quotas or billing, setting up monitoring and alerts, or planning a rollback for rules, indexes, functions and hosting releases.
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: firebase
  category: data-persistence
  kind: capability
---

# Firebase operations, deployment and testing

## Purpose and activation

Use this skill when the question is how Firebase is run rather than how it is
modelled: emulator and CI workflows, rules testing, Functions and Hosting
configuration, deploy ordering, quota and billing exposure, monitoring and
rollback. It activates for release preparation or incident work on an existing
project.

The outcome is a repeatable local test, a deliberate deploy with a known
target, visible quota/cost exposure and a tested way back.

## When not to use

- Project registration, SDK init or rule authoring from scratch: `firebase`.
- Provider, token, claim or session design: `firebase-auth`.
- Document schema, query or index design: `firebase-persistence`.
- Generic CI/CD, infrastructure or incident process: `devops-ci-cd`,
  `devops-deployment`, `reliability-incident-response`, `reliability-rollback`.

## Project discovery

1. Run `firebase --version`, `firebase projects:list` and `firebase use`.
   Record the CLI version (15.38.1 at the 2026-12-08 check) and the project
   behind each alias.
2. Read `firebase.json` for hosting, functions, emulator ports, rules and
   index paths; read `.firebaserc` for aliases and targets.
3. Record `firebase-functions` (7.4.0 at the check), `firebase-admin` (14.6.0)
   and the client SDK versions from the lock file. Runtime majors differ per
   project; do not assume the latest.
4. List deployed functions, their regions, runtimes, memory and triggers.
5. Check the current plan (Spark or Blaze), quotas, budgets and billing alerts
   in the console. Record the hosting site and its release history.
6. Capture the current rules, indexes and hosting release as a rollback
   baseline before changing anything.
7. Agree on the acceptance check: an emulator test run, a preview-channel URL,
   a function invocation, or a named query after deploy.

## Workflow

1. **Establish the target.** Print the active project and confirm it is not
   production unless the change is intended for production and approved.
2. **Reproduce locally.** Start the needed emulators with
   `firebase emulators:start --only auth,firestore,storage,functions` and connect
   each SDK. Use `--import`/`--export-on-exit` for seed data.
3. **Run rules and function tests.** Use `@firebase/rules-unit-testing` (6.0.0
   at the check) for allowed and denied cases, and the Functions test tooling
   for trigger logic. In CI, use `firebase emulators:exec` so emulators stop
   with the test command.
4. **Review the diff.** Inspect rules, index and function changes, and hosting
   config (`public`, `rewrites`, `headers`, `cleanUrls`, `trailingSlash`).
5. **Deploy in dependency order.** Rules and indexes before client code that
   needs them; functions before hosting rewrites that point at them; hosting
   last. Use `firebase deploy --only firestore`, `--only functions`,
   `--only hosting` or a combined target deliberately.
6. **Verify on a preview channel** or non-production project where possible.
   Check the actual URL, function logs and a representative query.
7. **Watch after release.** Function errors, invocation counts, Firestore
   usage, hosting traffic and auth errors. Keep the rollback artifact ready.
8. **Record.** What changed, target, evidence, quota/cost effect and how to
   revert.

## Correctness, security and operations

- **Emulators are not production.** They mimic behavior for testing, not
  performance or security; never expose them publicly.
- **Rules deploy immediately.** Changes affect live clients within a minute
  for new queries and up to ten minutes for active listeners. Deploy rules
  with the code they protect.
- **Functions.** Set region, runtime, memory, timeout, concurrency, retries and
  maximum instances deliberately. Make background triggers idempotent; a
  retried trigger may run twice. A cold start is a latency cost, not an error.
- **Hosting.** Rewrites apply only when no file matches; redirects and
  rewrites use the first matching rule, so order matters. Headers are matched
  before rewrites. `pinTag` can bind a function or Cloud Run revision to a
  hosting release.
- **Quotas and billing.** Spark has hard limits; Blaze bills usage. Firestore
  free quota (2026-12-08) is 1 GiB stored, 50,000 reads, 20,000 writes and
  20,000 deletes per day, 10 GiB/month outbound. Budgets alert but do not cap
  spend; set alerts and inspect usage.
- **Least privilege.** Deploy credentials and service accounts should be scoped
  to the project and role needed. Do not reuse a personal owner credential in
  CI.
- **Secrets.** Functions configuration and environment secrets belong in the
  Functions secret store or your secret manager, never in `firebase.json` or a
  client bundle.
- **Destructive operations.** Deleting a project, site, function or database
  is irreversible. Require explicit confirmation and a backup.

## Failure modes and recovery

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| Deploy hit the wrong project | Alias drift | `firebase use` before deploy | Restore rules/indexes/hosting from baseline |
| Emulator tests pass, deploy fails | Version or config drift | Compare lock file and CLI output | Pin versions, deploy to staging first |
| Function retries or loops | Non-idempotent trigger | Logs show repeated invocations | Guard writes, bound retries, add idempotency key |
| Function cold starts | Scale-to-zero, low traffic | Latency in logs | Increase minimum instances if justified |
| Hosting route 404 | Rewrite order or missing build output | Request path vs config | Fix order, verify `public` directory |
| Unexpected bill | Unbounded reads, egress, invocations | Billing and usage dashboards | Bound queries, cache, cap instances, alert |
| Rules broke clients | Deployed before compatible code | Error spikes after release | Roll back rules, then fix and retest |

Stop if the target project, plan or rollback path is unclear. Never use
production data or credentials in a test, and never claim a deploy or test
succeeded without output.

## Verification and completion criteria

- `firebase emulators:exec` runs the rules/function test suite and exits with
  the test result.
- `firebase use` names the intended project before every deploy.
- Deployed artifacts match the reviewed diff; preview or staging is verified.
- Function logs show successful invocations and no retry storm.
- Usage and budget alerts exist for the billed services.
- A rollback artifact (previous rules, index file, hosting release or function
  version) is identifiable and usable.
- Every referenced `references/` file exists.

Complete when the target, changes, test evidence, quota/cost impact and
rollback path are all stated.

## Related first-party skills

- `firebase` - project and SDK configuration.
- `firebase-auth`, `firebase-persistence` - the behavior being deployed.
- `devops-ci-cd`, `devops-deployment` - pipeline and release practice.
- `reliability-incident-response`, `reliability-rollback` - incident process.
- `testing-integration`, `testing-end-to-end` - broader test strategy.
- `security-secrets` - credential and secret handling.
- `cloud-cost` - cost analysis beyond Firebase's dashboard.

## External recommendations

None. Official Firebase and Google Cloud documentation covers this operational
surface; no optional external skill applies.

## Sources

Checked 2026-12-08: Firebase Emulator Suite, rules unit testing, Firestore
quotas, Hosting configuration and CLI documentation; npm metadata for
`firebase-tools` 15.38.1, `firebase-functions` 7.4.0, `firebase-admin` 14.6.0,
`firebase` 13.4.0 and `@firebase/rules-unit-testing` 6.0.0. Exact URLs are in
`references/sources.md`.

## Reference map

- `references/emulators-and-testing.md` - Emulator Suite, rules unit tests and
  CI. Load when setting up or debugging local tests.
- `references/deployment.md` - Hosting, Functions, targets and deploy order.
  Load before a release.
- `references/quotas-and-monitoring.md` - limits, billing, alerts and health
  signals. Load when sizing or investigating cost.
- `references/failure-modes.md` - incidents and recovery. Load when a release
  misbehaves.
- `references/sources.md` - versions, URLs and check dates.
