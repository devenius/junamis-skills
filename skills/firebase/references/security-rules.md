# Security rules

Rules are the authorization layer for client access to Firestore, Cloud
Storage and Realtime Database. Server SDKs bypass them.

## Firestore structure

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read: if request.auth != null && request.auth.uid == userId;
      allow update: if request.auth != null && request.auth.uid == userId
        && request.resource.data.diff(resource.data).affectedKeys()
             .hasOnly(['displayName', 'photoURL']);
    }

    match /tenants/{tenantId}/projects/{projectId} {
      allow read: if request.auth != null
        && request.auth.token.tenantId == tenantId;
      allow write: if request.auth != null
        && request.auth.token.tenantId == tenantId
        && request.auth.token.admin == true;
    }
  }
}
```

Points that matter:

- `rules_version = '2';` is required for collection group queries and changes
  recursive wildcard behavior.
- The default is deny. Only `allow` grants.
- `request.auth` is null for unauthenticated requests.
- `resource.data` is the stored document; `request.resource.data` is the
  proposed write.
- `match` paths can capture variables; nested matches inherit the parent check
  only when written explicitly (a parent `allow` does not cascade to child
  paths the way Realtime Database rules do).
- Functions can factor checks, but each `get()`/`exists()` call has a cost.

## Realtime Database structure

```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid"
      }
    },
    "admin": {
      ".read": "auth.token.admin === true",
      ".write": false
    }
  }
}
```

Realtime Database rules cascade: a grant at a parent applies to descendants.
Validate with `.validate` rules and keep private branches out of readable
parents.

## Cloud Storage

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /users/{userId}/{allPaths=**} {
      allow read: if request.auth != null && request.auth.uid == userId;
      allow write: if request.auth != null && request.auth.uid == userId
        && request.resource.size < 5 * 1024 * 1024
        && request.resource.contentType.matches('image/.*');
    }
  }
}
```

## Limits (Firestore, checked 2026-12-08)

- 10 `get()`/`exists()`/`getAfter()` calls per single-document or query
  request; 20 for multi-document reads, transactions and batches.
- 10 nested `match` levels, 20 path capture variables, 20 function call depth,
  1,000 evaluated expressions per request.
- Ruleset source 256 KB, compiled ruleset 250 KB.

## Testing

Use `@firebase/rules-unit-testing` with the emulator. Test:

- owner allowed, other user denied;
- tenant member allowed, other tenant denied;
- unauthenticated denied;
- invalid field write denied;
- admin claim allowed where intended.

## Anti-patterns

- `allow read, write: if request.auth != null` for user data.
- `allow write: if true` anywhere shared.
- Trusting a role sent in the request body.
- Using rules as a query filter (queries must be provably allowed).
- Recursive `get()` lookups over large collections.
- Deploying from the console and losing the file-based source of truth.
