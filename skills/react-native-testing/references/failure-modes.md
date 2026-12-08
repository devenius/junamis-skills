# Failure modes and false-green diagnostics

## When to load this reference

Load when tests fail confusingly, pass without proving anything, or when a test artifact may contain sensitive data.

## Diagnostic table

| Symptom | Likely cause | Recovery |
|---|---|---|
| `NativeModule is null` | Real native module imported in Node, or missing Jest mock | Mock the documented module boundary; keep a native/device test |
| `useNavigation` not inside a navigator | Screen rendered in isolation | Render inside a real `NavigationContainer` |
| `act(...)` warning | State update outside `act` | Await the interaction; wrap async updates in `act` |
| Intermittent timeout | Unawaited promise, real timer, animation | Use `findBy`/`waitFor`, fake timers deliberately, disable animations |
| Passes locally, fails in CI | Toolchain drift, slower machine, missing emulator image | Pin versions; reproduce the CI config |
| Snapshot passes but UI broken | Snapshot is not a behavior contract | Add role/state/interaction assertions |
| Test passes while feature broken | Over-mocking or asserting internals | Reduce mocks; assert user-visible behavior; add a native check |
| State leaks between tests | Storage, keychain, permissions, query cache | Reset in setup/teardown; fresh app state per E2E flow |
| E2E flaky under load | Synchronization gaps, animation, network | Stabilize waits, reset app state, quarantine with owner/expiry |
| Release-only crash | Hermes/minification/R8/config difference | Smoke the release artifact, not just debug |

## False-green checklist

- Is the assertion actually reached (no early return, no swallowed error)?
- Is the native module mocked to always succeed?
- Does the test assert a user-visible outcome, or an internal prop?
- Did the E2E run on the OS/device where the bug exists?
- Is the build under test debug or release?
- Are permissions, network and storage in the state the test assumes?

## Artifact privacy

Screenshots, videos, logs and traces can contain access tokens, emails, names, addresses and payment data. If a real token or customer data appears in an artifact:

1. Stop sharing the artifact; restrict access and delete it from CI storage.
2. Rotate any exposed credential.
3. Replace fixtures with synthetic data and add redaction to the capture step.
4. Notify the owner and record the incident; do not paste the secret into a ticket or chat.

## Reporting blocked work

Name the exact gap: which device, OS, build or external service was unavailable, what was verified instead, and what remains unproven. Never describe an unrun test as passing.
