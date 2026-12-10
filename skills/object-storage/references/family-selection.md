# Family selection

Load this when several object-storage concerns overlap or you must justify which
capability owns a task.

## Decision order

Provider and platform first, then the object model, then the write path, then lifetime,
then read path. A delivery decision made before the upload and validation boundary is
usually wasted work.

1. `object-storage-providers` or `self-hosted-object-storage` — which service, managed or self-run, region, API surface and IAM shape.
2. `object-storage` (this skill) — the object model, consistency, durability, cost.
3. `object-storage-uploads` — how bytes get in and are validated.
4. `object-storage-lifecycle` — how long they stay and how they are deleted.
5. `object-storage-delivery` — how they are read and cached.

## Signals and owners

| Signal in the request | Primary owner | Why |
|---|---|---|
| "Which provider should we use?" / "Migrate from S3 to R2" | `object-storage-providers` | Portability and compatibility |
| "Run our own S3" / "MinIO replacement" / on-prem durability and backup | `self-hosted-object-storage` | You operate the service yourself |
| "Design our file storage" / "add uploads" | `object-storage` | Broad, needs the model first |
| "Presigned URL", "multipart", "resumable", "virus scan" | `object-storage-uploads` | Write path |
| "Expire after 30 days", "legal hold", "archive tier", "delete safely" | `object-storage-lifecycle` | Data lifetime |
| "Public bucket", "signed download", "CDN", "cache-control", "range" | `object-storage-delivery` | Read path |
| "Query files by owner" | `database` | The object store is not a query engine |
| "Users sign in before download" | `authentication-authorization` | Identity and permission |
| "Keys leaked" | `security-secrets` | Secret lifecycle |

## Combination rules

- Upload + delivery is common: sign a write URL, then serve the result through a
  private read path. Load both and state the boundary.
- Lifecycle + delivery interact through caching and archival: do not archive an object
  that a cache behavior still expects to serve at low latency.
- Provider + everything: a provider migration changes upload, lifecycle and delivery
  APIs at once. Scope it as a project, not a bucket rename.
- Self-hosted + upload/lifecycle/delivery: you own the compatibility surface, so verify
  each feature against the exact build before promising it.
- Do not load all five children because the family exists. Load the ones the evidence
  names, and say why the others are excluded.

## Anti-patterns

- Using `object-storage` for a narrow task that a capability already owns.
- Treating `related` as a transitive dependency and loading the whole catalog.
- Making a delivery decision before the upload boundary is defined.
- Letting a provider-specific skill restate generic storage guidance.
