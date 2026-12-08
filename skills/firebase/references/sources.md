# Sources

All sources opened and checked on **2026-12-08**. Versions are what the npm
registry returned on that date; a project may run older majors, so always read
its lock file.

## SDK and tool versions

| Package | Version | Source URL |
|---|---|---|
| `firebase` (web modular) | 13.4.0 | https://registry.npmjs.org/firebase/latest |
| `@firebase/firestore` (bundled) | 4.20.0 | https://registry.npmjs.org/firebase/latest |
| `firebase-admin` (Node.js) | 14.6.0 | https://registry.npmjs.org/firebase-admin/latest |
| `firebase-functions` | 7.4.0 | https://registry.npmjs.org/firebase-functions/latest |
| `firebase-tools` (CLI) | 15.38.1 | https://registry.npmjs.org/firebase-tools/latest |
| `@firebase/rules-unit-testing` | 6.0.0 | https://registry.npmjs.org/@firebase/rules-unit-testing/latest |

## Documentation

| Topic | URL |
|---|---|
| Firebase documentation index | https://firebase.google.com/docs |
| Emulator Suite | https://firebase.google.com/docs/emulator-suite |
| Firestore security rules | https://firebase.google.com/docs/firestore/security/get-started |
| Firestore indexing | https://firebase.google.com/docs/firestore/query-data/indexing |
| Firestore transactions and batches | https://firebase.google.com/docs/firestore/manage-data/transactions |
| Firestore quotas and limits | https://firebase.google.com/docs/firestore/quotas |
| Hosting full configuration | https://firebase.google.com/docs/hosting/full-config |
| Rules unit testing | https://firebase.google.com/docs/rules/unit-tests |
| Verify ID tokens | https://firebase.google.com/docs/auth/admin/verify-id-tokens |
| Custom claims | https://firebase.google.com/docs/auth/admin/custom-claims |
| Session management | https://firebase.google.com/docs/auth/admin/manage-sessions |

## Caveats

- Version numbers are point-in-time. Re-check with `npm view <pkg> version`
  or the registry URL before quoting them.
- Documentation describes current behavior; older SDK majors may differ in API
  names (namespaced vs modular) and defaults.
- The emulator is built for accuracy, not performance or security, and is not
  a production substitute.
- Quotas and billing terms change; treat the figures here as checked on
  2026-12-08, not permanent.
