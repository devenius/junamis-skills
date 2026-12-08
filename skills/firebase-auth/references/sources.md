# Sources

All sources opened and checked on **2026-12-08**. Versions come from the npm
registry on that date; projects may run older majors, so read the lock file.

## SDK versions

| Package | Version | Source URL |
|---|---|---|
| `firebase` (web) | 13.4.0 | https://registry.npmjs.org/firebase/latest |
| `firebase-admin` | 14.6.0 | https://registry.npmjs.org/firebase-admin/latest |
| `@firebase/rules-unit-testing` | 6.0.0 | https://registry.npmjs.org/@firebase/rules-unit-testing/latest |
| `firebase-tools` | 15.38.1 | https://registry.npmjs.org/firebase-tools/latest |

## Documentation

| Topic | URL |
|---|---|
| Firebase Auth overview | https://firebase.google.com/docs/auth |
| Verify ID tokens | https://firebase.google.com/docs/auth/admin/verify-id-tokens |
| Custom claims | https://firebase.google.com/docs/auth/admin/custom-claims |
| Session management and revocation | https://firebase.google.com/docs/auth/admin/manage-sessions |
| Firebase Security Rules | https://firebase.google.com/docs/rules |
| Rules unit testing | https://firebase.google.com/docs/rules/unit-tests |
| Emulator Suite | https://firebase.google.com/docs/emulator-suite |
| Firestore rules | https://firebase.google.com/docs/firestore/security/get-started |

## Verified facts and caveats

- ID tokens last one hour; refresh tokens expire on user deletion, disablement
  or a major account change (password/email update).
- Custom claims are capped at 1000 bytes and propagate on the next token
  issuance, refresh after expiry, or forced refresh.
- Admin SDK `verifyIdToken(token, checkRevoked)` performs an extra backend
  round trip when revocation checking is enabled.
- Rules document-access limits apply per request; excessive `get()`/`exists()`
  calls deny the request.
- Documentation reflects current behavior; namespaced (v8) and older Admin SDK
  APIs differ. Detect the installed major before quoting API names.
- The Auth emulator is a test aid, not a byte-for-byte production replica.
