# Sources

All sources opened and checked on **2026-12-08**. Versions come from the npm
registry on that date; re-check before quoting them.

## Tool and SDK versions

| Package | Version | Source URL |
|---|---|---|
| `firebase-tools` (CLI) | 15.38.1 | https://registry.npmjs.org/firebase-tools/latest |
| `firebase-functions` | 7.4.0 | https://registry.npmjs.org/firebase-functions/latest |
| `firebase-admin` | 14.6.0 | https://registry.npmjs.org/firebase-admin/latest |
| `firebase` (web) | 13.4.0 | https://registry.npmjs.org/firebase/latest |
| `@firebase/rules-unit-testing` | 6.0.0 | https://registry.npmjs.org/@firebase/rules-unit-testing/latest |

## Documentation

| Topic | URL |
|---|---|
| Firebase documentation index | https://firebase.google.com/docs |
| Emulator Suite | https://firebase.google.com/docs/emulator-suite |
| Rules unit testing | https://firebase.google.com/docs/rules/unit-tests |
| Firestore quotas and limits | https://firebase.google.com/docs/firestore/quotas |
| Hosting full configuration | https://firebase.google.com/docs/hosting/full-config |
| Cloud Functions | https://firebase.google.com/docs/functions |
| Firebase CLI | https://firebase.google.com/docs/cli |
| Billing and budgets | https://firebase.google.com/pricing |

## Verified operational facts

- `emulators:exec` starts emulators, runs a command and stops them with the
  command's status.
- Hosting priority: reserved paths, redirects, static content, rewrites, 404;
  first matching redirect/rewrite wins; headers match before rewrites.
- Firestore free tier: 1 GiB stored, 50k reads, 20k writes, 20k deletes/day,
  10 GiB/month outbound.
- Budgets alert but do not cap spending.
- Emulators are for accuracy, not performance or security, and are not for
  production.

## Caveats

- Quota and pricing figures are point-in-time and can change.
- Product availability depends on the Spark/Blaze plan and region.
- Function runtime and Node.js support windows change; check the project's
  configured runtime rather than assuming the newest.
- The emulator does not reproduce production latency, quota or cold starts.
