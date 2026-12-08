# Emulator testing for auth and rules

Versions checked 2026-12-08: `@firebase/rules-unit-testing` 6.0.0 (peer
`firebase` ^13.0.0, Node.js >= 24.12.0), `firebase-tools` 15.38.1.

## Setup

```bash
firebase emulators:exec --only auth,firestore,storage "npm run test:rules"
```

```js
import { readFileSync } from "node:fs";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";

let env;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-auth-rules",
    firestore: {
      rules: readFileSync("firestore.rules", "utf8"),
      host: "127.0.0.1",
      port: 8080,
    },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
});
```

## Contexts

```js
const alice = env.authenticatedContext("alice", { tenantId: "acme" });
const bob = env.authenticatedContext("bob", { tenantId: "other" });
const admin = env.authenticatedContext("root", { admin: true });
const anon = env.unauthenticatedContext();

const aliceDb = alice.firestore();
```

Seed data without rules:

```js
await env.withSecurityRulesDisabled(async (ctx) => {
  await setDoc(doc(ctx.firestore(), "tenants/acme/docs/1"), {
    owner: "alice",
  });
});
```

## Cases that matter

```js
test("owner can read", async () => {
  await assertSucceeds(getDoc(doc(aliceDb, "users/alice")));
});

test("other user cannot read", async () => {
  await assertFails(getDoc(doc(bobDb, "users/alice")));
});

test("anonymous cannot read", async () => {
  await assertFails(getDoc(doc(anon.firestore(), "users/alice")));
});

test("tenant member can read tenant doc", async () => {
  await assertSucceeds(getDoc(doc(aliceDb, "tenants/acme/docs/1")));
});

test("other tenant cannot read", async () => {
  await assertFails(getDoc(doc(bobDb, "tenants/acme/docs/1")));
});

test("owner cannot change protected field", async () => {
  await assertFails(
    setDoc(doc(aliceDb, "users/alice"), { role: "admin" }, { merge: true })
  );
});
```

Cover `get`, `list` (a query), `create`, `update` and `delete` where the rules
distinguish them.

## Token behavior tests

Rules tests mock auth; they do not exercise real token issuance. Test the
backend separately with a real or emulator-issued token:

- valid token accepted;
- expired token rejected;
- wrong audience/project rejected;
- revoked token rejected when `checkRevoked` is used;
- unverified email rejected where the policy requires verification;
- claim change visible only after refresh.

The Auth emulator can issue tokens for integration tests, but do not assume its
behavior matches production in every detail.

## CI hygiene

- Use `emulators:exec` so emulators stop with the suite.
- Use a `demo-` project id; no production credentials.
- Clear emulator data between tests.
- Fail on unexpected allow, not only on unexpected deny.
- Keep Node and the testing library within the documented engine range.
- Do not print tokens or user data in test output.

## Anti-patterns

- Testing only the happy path.
- Using the Admin SDK to test client rules (it bypasses them).
- Reusing a single context for different users.
- Asserting a denial without checking the reason is authorization, not a typo.
- Running rules tests against a real project.
