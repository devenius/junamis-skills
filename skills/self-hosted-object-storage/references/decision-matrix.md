# Decision matrix

Use this when the choice is still open. Score only the requirements that matter, and record the version and date you checked.

## Requirement to candidate

| Requirement | Strong fit | Weak fit | Why |
|---|---|---|---|
| Very large object/file counts, mixed S3 + POSIX + tables | SeaweedFS | Garage (object focus) | SeaweedFS separates blobs from metadata and scales volume servers |
| Small team, low ops, geo-distributed S3 | Garage | SeaweedFS (more components) | Garage is a single binary per node with a zone-aware layout |
| Strict Apache-2.0-only policy | SeaweedFS core | Garage, MinIO (AGPL) | Licence differs; Enterprise features are commercial |
| Existing MinIO deployment | Keep read-only until migrated | Starting fresh on MinIO | Community repo archived 2026-04-25 |
| Needs versioning, object lock, lifecycle, tagging, IAM/STS | SeaweedFS | Garage | Verify per operation, not per project |
| Needs ACL or bucket policy semantics | SeaweedFS (policy) | Garage (own permission system) | Garage implements no S3 ACL/policy |
| Needs SSE-S3/KMS | SeaweedFS, MinIO | Garage (only SSE-C) | Confirm key providers and version |
| Heterogeneous disks and multi-HDD nodes | Both | - | Check how capacity is assigned |
| Cross-datacenter active-active | SeaweedFS cross-cluster or Garage multi-zone | Single-node MinIO | Design differs; test conflict behavior |

## Eliminating candidates

Remove a project when any of these is true:

- It cannot implement an S3 operation the application cannot change.
- Its licence is unacceptable for how the service will be offered.
- It is unmaintained and will not receive security fixes.
- It cannot meet the durability or capacity target on the available hardware.

Do not remove a project because a comparison table says it is slower; benchmark on your workload.

## Recording the decision

State: the requirement, the candidates, the decisive criterion, the rejected alternatives with reasons, the chosen version, and what evidence would reopen the decision. A decision without a rejected alternative is usually a preference, not a decision.
