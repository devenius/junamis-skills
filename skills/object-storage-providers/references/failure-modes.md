# Failure modes

Load this when a provider-dependent feature works in one environment but not another.

## Triage

1. Which provider, endpoint, region and SDK version is this request using?
2. Is the failure at signing, transport, policy or semantics?
3. Does the operation appear on the target's compatibility page?
4. Does the same operation succeed with the provider's native SDK?
5. Does it succeed against S3 with the same parameters?

## Catalogue

| Failure | Symptom | Cause | Recovery |
|---|---|---|---|
| Presigned POST unsupported | Browser upload 400/501 on R2 | POST not implemented | Presigned PUT plus size check, or proxy |
| Signature mismatch | 403, `SignatureDoesNotMatch` | Wrong region/endpoint/header/algorithm | Align signer and request; sign exact headers |
| Wrong region | 301/400 or high latency | Region `auto` vs a real region | Set the endpoint and region the provider expects |
| ACL ignored | Object unexpectedly public or private | Compatible service does not implement ACLs | Use bucket/token policy; re-audit access |
| Versioning missing | Overwrites are unrecoverable | Target lacks versioning | Enable if available; else copy-before-overwrite |
| Lifecycle action missing | Rule accepted but nothing happens | Unimplemented action | Check compatibility; implement cleanup externally |
| ETag differs | Dedup or integrity check breaks | Different multipart ETag algorithm | Store your own checksum |
| Checksum header rejected | 400 on upload | Unsupported algorithm | Use the target's supported algorithm |
| Conditional write unsupported | 412/501 or overwrite | Feature not implemented | Unique keys or server-side lock |
| Event notification missing | Downstream jobs stop | Different event system | Re-create on the target's event service |
| Partial copy | Object count lower | Interrupted migration | Resume from manifest; verify |
| Silent corruption | Checksum mismatch | Tool bug or network | Re-copy; verify before deleting |
| Metadata lost | Wrong type or missing tags | Only bytes copied | Migrate metadata explicitly |
| Early-deletion charge | Bill after source cleanup | Minimum storage duration | Wait out the duration |
| Egress spike | Migration bill | Source egress | Estimate; schedule; use a transfer service |
| Split-brain writes | Objects in two providers | Clients not all switched | Inventory clients; dual-read; reconcile |
| Rollback impossible | Source deleted too soon | Premature cleanup | Keep source until the window closes |

## Rule

Never delete the source or revoke the old key to "force" a cutover. Prove the
target, then retire the source.
