# Emulators and testing

Versions checked 2026-12-08: `firebase-tools` 15.38.1,
`@firebase/rules-unit-testing` 6.0.0, `firebase-functions` 7.4.0.

## Emulator Suite

The suite covers Firestore, Realtime Database, Storage, Authentication,
Hosting, Cloud Functions (beta), Pub/Sub (beta) and Extensions (beta).
Firestore, Realtime Database and Storage emulate Security Rules.

```bash
firebase emulators:start --only auth,firestore,storage,functions
firebase emulators:exec --only auth,firestore "npm test"
firebase emulators:start --import=./seed --export-on-exit
```

`emulators:exec` is the CI form: it starts emulators, runs the command, and
stops them, returning the command's exit status.

## Configuration

```json
{
  "emulators": {
    "auth": { "port": 9099 },
    "firestore": { "port": 8080 },
    "database": { "port": 9000 },
    "storage": { "port": 9199 },
    "functions": { "port": 5001 },
    "hosting": { "port": 5000 },
    "ui": { "enabled": true, "port": 4000 },
    "singleProjectMode": true
  }
}
```

Pin ports so SDKs and scripts agree. Use `singleProjectMode` when tests use one
project id.

## Connecting SDKs

```js
if (process.env.FIREBASE_EMULATOR === "1") {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
  connectFunctionsEmulator(functions, "127.0.0.1", 5001);
}
```

Connect before the first operation on each service. A common bug is calling
`getFirestore()` operations before `connectFirestoreEmulator`.

## Rules unit testing

```js
const env = await initializeTestEnvironment({
  projectId: "demo-ops",
  firestore: {
    rules: readFileSync("firestore.rules", "utf8"),
    host: "127.0.0.1",
    port: 8080,
  },
});
```

Use `authenticatedContext`, `unauthenticatedContext`,
`withSecurityRulesDisabled`, `assertSucceeds`, `assertFails` and the
per-product clear methods. Test allowed and denied paths, then clean up with
`env.cleanup()`.

## Functions testing

- Unit-test pure handlers by extracting business logic from the trigger
  wrapper.
- Integration-test triggers against the emulators.
- Assert idempotency: invoke the same event twice and check the effect is
  applied once.
- Bound retries in configuration and test a failing dependency.

## CI checklist

- Pin Node, the CLI and the SDK versions.
- Use a `demo-` project id and no production credentials.
- Cache dependencies, not emulator state.
- Start only the emulators the suite needs.
- Fail the job on flaky auth by retrying deliberately, not by ignoring.
- Publish the test output; never claim a pass without it.
- Do not print tokens, user data or service-account contents.

## What emulators do not prove

- Production performance, quota or cold-start behavior.
- Exact Auth token semantics in every edge case.
- Real network failures, retries and billing.
- Security of the deployed configuration.

Pair emulator tests with a staging deploy and a post-deploy smoke check.
