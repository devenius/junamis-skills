# Security groups and network ACLs

## Security groups

- Attached to resources (ENIs), not subnets. One resource can have several.
- **Stateful, allow-only**: if inbound is allowed, the reply is automatically allowed regardless of outbound rules.
- Rules specify source/destination, protocol and port. Reference another security group as the source to express "app may reach database".
- Default security group exists per VPC; do not rely on it.
- There are quotas on groups per VPC, rules per group, and groups per ENI.

Best practice: one group per role, minimum groups, specific sources, no `0.0.0.0/0` on administrative ports.

## Network ACLs

- Attached to subnets. One ACL per subnet, one ACL can serve many subnets.
- **Stateless, allow and deny**, ordered rules from 1 to 32766, lowest number first, first match wins.
- Rule numbers should be spaced (10, 20, 100) to allow insertion.
- Default ACL allows all; a custom ACL denies all until you add rules.
- Because they are stateless, you must allow both the request port and the ephemeral return ports (for example 1024-65535) in the appropriate direction.

## When to use which

| Goal | Use |
|---|---|
| Least-privilege access between resources | Security group |
| Explicit deny of a CIDR or port at subnet boundary | NACL |
| Defense in depth | Both, with non-conflicting intent |
| Simple, correct default | Security group; leave the default NACL or a deliberate one |

## Debugging a blocked path

1. Confirm the security group on the source allows outbound and the destination allows inbound (or use group references).
2. If that looks correct, check the NACL on both subnets for both directions, including ephemeral ports.
3. Check that the traffic is not being redirected by a route or appliance.
4. Use flow logs with `ACCEPT`/`REJECT` to see which layer drops.

Do not "fix" a block by widening to `0.0.0.0/0`; find the exact missing source or port.
