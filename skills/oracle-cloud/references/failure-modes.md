# Failure modes

Load when an OCI scope, policy, region or verification failure is in front of you, or when you must state honestly what could not be checked.

## Scope and region

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Wrong region | Resource "missing" | `oci iam region-subscribed list`; confirm the console region | Re-list in the correct region; remember AD-specific resources |
| Wrong compartment | Resource duplicated or absent | `oci iam compartment list`; check subcompartments | Re-list recursively; confirm the resource's compartment OCID |
| AD mismatch | Volume will not attach | Instance and volume must be in the same AD | Recreate or restore the volume in the instance's AD |
| Assumed three ADs | Placement design fails in a one-AD region | `oci iam availability-domain list` | Use fault domains, or choose another region, and document the risk |
| Realm mismatch | A region cannot be subscribed | Realm of the tenancy | Use a region inside the realm |

## Identity and policy

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Missing grant | `NotAuthorizedOrNotFound` | Effective policy, compartment path, resource-type | Ask the tenancy admin for the narrowest grant |
| Over-broad grant | Caller can delete or write policy unexpectedly | Inspect `manage` statements and policy-write access | Replace with specific resource-types |
| Stale credential | 401 or key errors | `oci setup config`; key fingerprint | Rotate keys; prefer instance principals |
| Dynamic-group mismatch | Instance principal denied | Matching rule against instance metadata | Correct the rule; verify by listing as the principal |
| Domain confusion | Group exists but has no access | Which identity domain the group belongs to | Reference the correct domain or group |

## Verification and honesty

| Failure | Symptom | Recovery |
|---|---|---|
| Unverified claim | "It exists" / "it was deleted" with no evidence | Withdraw; run the read-only command; record output and date |
| Work request assumed complete | Delete or create still running | `oci work-request get`; check lifecycle state and errors |
| Backup assumed | Volume terminated with no backup | Check backup policy and retained backups before termination |
| Silent drift | Console change not in IaC | Compare live state to configuration; record drift |

## Reporting blocked work

State: what you tried, the exact error or gap, what access or decision is required, who owns it, and what remains unverified. Do not fabricate OCIDs, limits or command output.
