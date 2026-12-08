# Failure modes

Load when a compute launch, capacity, volume attach, scaling or connectivity problem is in front of you.

## Launch and capacity

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Out of host capacity | `Out of host capacity` | Shape/AD has no capacity | Try another AD or shape, request capacity, or another region |
| Image incompatible | Boot failure or launch rejection | Arm image on x86 shape, or old image on flex shape | Use a matching, recent image |
| Limit reached | `LimitExceeded` | Compute service limit or compartment quota | Request increase or free resources |
| Policy missing | `NotAuthorizedOrNotFound` | Effective IAM policy | Confirm launch needs instance-family plus network use |
| Subnet full | Launch fails | Count of available IPs in subnet | Use a larger subnet or another |

## Volumes

| Failure | Symptom | Recovery |
|---|---|---|
| Volume in another AD | Attach fails | Recreate or restore in the instance's AD |
| Attachment type mismatch | Volume not visible | Use iSCSI or paravirtualized as supported by the image |
| Boot volume deleted on termination | Data lost | Restore from backup; set preserve policy next time |
| Orphaned boot volumes | Unexpected storage bill | Audit unattached volumes and delete or snapshot |

## Network and firewall

| Failure | Symptom | Recovery |
|---|---|---|
| No internet | Cannot reach the internet | Check internet/NAT gateway, route rule, public IP, security rules, OS firewall |
| No service access | Object Storage fails from private subnet | Add service gateway and route |
| SSH open to world | Port 22 reachable from 0.0.0.0/0 | Narrow to a bastion or authorized CIDR; prefer NSG |
| NSG not applied | Rules seem ignored | Confirm the VNIC is in the NSG; some services do not support NSG |
| Stateful/stateless conflict | Intermittent drops | Use one model per flow |
| Peering broken | VCNs cannot reach each other | Check LPG/RPC, route tables on both sides, and security rules |

## Scaling

| Failure | Symptom | Recovery |
|---|---|---|
| Autoscaler flapping | Instances churn | Raise cooldown, smooth the metric, set sensible min |
| Runaway scale-out | Cost spike | Set maximum; alert on size |
| Pool drift | Live instances differ from configuration | Reconcile or recreate from the instance configuration |
| OKE pods pending | No node capacity | Adjust requests, node pool size, or autoscaler limits |

## Honesty checks

- A launch that succeeded once is not a capacity guarantee.
- A security rule that looks correct may be shadowed by another list; verify with a real connection test.
- Report what you did not test: failover, load, cross-AD latency, sustained throughput.
