# Security rules for identity

Rules decide access for client SDKs. Keep them in lockstep with the backend
authorization model.

## Firestore predicates

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() {
      return request.auth != null;
    }
    function owns(userId) {
      return signedIn() && request.auth.uid == userId;
    }
    function inTenant(tenantId) {
      return signedIn() && request.auth.token.tenantId == tenantId;
    }

    match /users/{userId} {
      allow get: if owns(userId);
      allow update: if owns(userId)
        && request.resource.data.diff(resource.data).affectedKeys()
             .hasOnly(['displayName']);
      allow create, delete: if false; // handled server-side
    }

    match /tenants/{tenantId}/documents/{docId} {
      allow read: if inTenant(tenantId);
      allow write: if inTenant(tenantId)
        && request.auth.token.editor == true;
    }
  }
}
```

Key points:

- Separate `get`, `list`, `create`, `update`, `delete` when they differ.
- `request.auth.uid` is the verified uid; `request.auth.token` holds claims.
- `resource.data` is the stored document, `request.resource.data` the proposed
  one.
- Rules are not filters: a query must be provably allowed for its whole result
  set.
- Each `get()`/`exists()` costs against the request access limits.

## Storage predicates

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /users/{userId}/{allPaths=**} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId;
    }
    match /tenants/{tenantId}/{allPaths=**} {
      allow read: if request.auth != null
        && request.auth.token.tenantId == tenantId;
      allow write: if request.auth != null
        && request.auth.token.tenantId == tenantId
        && request.auth.token.editor == true;
    }
  }
}
```

Also validate size and content type on write.

## Realtime Database predicates

```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid",
        ".validate": "newData.hasChildren(['displayName'])"
      }
    },
    "tenants": {
      "$tenantId": {
        ".read": "auth != null && auth.token.tenantId === $tenantId",
        ".write": "auth != null && auth.token.tenantId === $tenantId && auth.token.editor === true"
      }
    }
  }
}
```

Realtime Database rules cascade to children; a broad `.read` at a parent
exposes everything below it. Use `.validate` for shape and keep private data
out of readable subtrees.

## Interaction with the backend

| Decision | Backend | Rules |
|---|---|---|
| Who is this user? | `verifyIdToken` | `request.auth.uid` |
| What role? | claim from verified token | `request.auth.token.role` |
| Revoked? | `checkRevoked` | compare `auth_time` to stored revocation |
| Field limits? | application validation | `request.resource.data` checks |

Both layers must agree. A rule that is stricter than the app is a bug; a rule
that is looser is a vulnerability.

## Checklist

- Deny by default.
- No `if request.auth != null` on user-owned data.
- Tenant claim compared to the path, not trusted from the body.
- Field-level validation on update.
- No unbounded cross-document reads.
- Tests for owner, other user, other tenant and anonymous.
- Rules source in version control, deployed through the CLI.
