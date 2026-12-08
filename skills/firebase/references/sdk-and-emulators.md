# SDK initialisation and the Emulator Suite

Versions checked 2026-12-08: `firebase` 13.4.0 (modular web API),
`firebase-admin` 14.6.0 (Node.js >= 22), `firebase-tools` 15.38.1,
`firebase-functions` 7.4.0. Older projects may use the namespaced API or an
older Admin SDK; detect from the lock file before advising.

## Web modular API

```js
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const config = { /* project identifiers */ };
const app = getApps().length ? getApp() : initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);
```

Why this shape:

- `initializeApp` registers an app; calling it twice for the same name throws.
- `getApps()`/`getApp()` make hot reload and module re-evaluation idempotent.
- Service getters are cheap and tree-shakeable; import only the services used.
- `getFirestore(app)` must be called before any other Firestore function.
- Configure persistence once with `initializeFirestore(app, { ... })` rather
  than calling a second initializer.

The namespaced API (`firebase.initializeApp`, `firebase.firestore()`) still
exists for compatibility. Do not mix modular and compat imports in one module.

## Admin SDK

```js
import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

initializeApp(); // application default credentials on Google infrastructure
const auth = getAuth();
```

- Server only. Never ship service-account credentials or the Admin SDK to a
  client.
- On Google infrastructure, application default credentials are enough.
  Elsewhere, pass a service account from the server environment.
- Set `GOOGLE_CLOUD_PROJECT` or an explicit project id so token verification
  has an audience to check.

## Emulator Suite

`firebase.json`:

```json
{
  "emulators": {
    "auth": { "port": 9099 },
    "firestore": { "port": 8080 },
    "storage": { "port": 9199 },
    "functions": { "port": 5001 },
    "ui": { "enabled": true }
  }
}
```

Start and stop:

```bash
firebase emulators:start --only auth,firestore,storage,functions
firebase emulators:exec --only firestore "npm test"
firebase emulators:start --import=./seed --export-on-exit
```

Client wiring (web):

```js
import { connectAuthEmulator } from "firebase/auth";
import { connectFirestoreEmulator } from "firebase/firestore";

if (import.meta.env.DEV) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}
```

Rules of thumb:

- Connect every SDK the app uses, and assert the emulator host in tests so a
  misconfiguration cannot silently hit production.
- Use `--import`/`--export-on-exit` for repeatable seed data.
- The emulator is for accuracy, not performance or security. Never expose it.
- Emulator project ids conventionally use the `demo-` prefix; no real project
  is contacted.

## Hosting and Functions wiring

```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{ "source": "**", "destination": "/index.html" }]
  },
  "functions": { "source": "functions" }
}
```

Rewrites only apply when no static file matches, and the first matching rule
wins. Put API rewrites before the SPA catch-all.

## Verification

- App logs the emulator host/port at startup in development.
- `firebase emulators:exec` exits with the test result.
- Production build contains no admin credentials or emulator URLs.
