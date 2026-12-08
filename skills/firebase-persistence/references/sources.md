# Sources

All sources opened and checked on **2026-12-08**. Versions are from the npm
registry on that date; always check a project's lock file.

## SDK versions

| Package | Version | Source URL |
|---|---|---|
| `firebase` (web) | 13.4.0 | https://registry.npmjs.org/firebase/latest |
| `@firebase/firestore` (bundled) | 4.20.0 | https://registry.npmjs.org/firebase/latest |
| `firebase-admin` | 14.6.0 | https://registry.npmjs.org/firebase-admin/latest |
| `firebase-tools` | 15.38.1 | https://registry.npmjs.org/firebase-tools/latest |

## Documentation

| Topic | URL |
|---|---|
| Firestore documentation | https://firebase.google.com/docs/firestore |
| Security rules | https://firebase.google.com/docs/firestore/security/get-started |
| Indexing | https://firebase.google.com/docs/firestore/query-data/indexing |
| Transactions and batches | https://firebase.google.com/docs/firestore/manage-data/transactions |
| Offline persistence | https://firebase.google.com/docs/firestore/manage-data/enable-offline |
| Quotas and limits | https://firebase.google.com/docs/firestore/quotas |
| Realtime Database | https://firebase.google.com/docs/database |

## Verified limits (Firestore)

- Document 1 MiB; API request 10 MiB.
- Transaction 270 s total, 60 s idle.
- 500 field transformations per document per commit.
- 40,000 index entries per document.
- Rules document access: 10 per single-document/query request, 20 per
  multi-document read, transaction or batch.
- Ruleset: 256 KB source, 250 KB compiled.
- Free quota: 1 GiB stored, 50k reads, 20k writes, 20k deletes per day,
  10 GiB/month outbound.

## Caveats

- Firestore has multiple editions (Standard/Enterprise) and modes; feature
  availability differs. Confirm the edition in the project.
- Offline persistence support differs by platform and browser.
- Pricing and quota figures change; re-verify before relying on them.
- Documentation reflects the current SDK; the namespaced API differs from the
  modular one.
