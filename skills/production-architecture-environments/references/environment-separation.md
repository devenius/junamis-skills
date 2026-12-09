# Environment separation

## When to load this reference

Load when you are defining environment classes, drawing isolation boundaries, deciding what data and credentials a lower environment may hold, or reviewing whether two environments are actually separate.

## Environment classes

| Class | Purpose | Data rule | Lifetime | Typical owner |
|---|---|---|---|---|
| Local | Developer iteration | Synthetic fixtures only | Developer-controlled | Developer |
| Test | Automated checks | Disposable, seeded per run | Per run | Delivery team |
| Preview | Review one change | Sanitized subset or synthetic, never production credentials | Hours to days, TTL enforced | Change author and platform |
| Staging | Pre-production verification | Production-like shape, isolated and usually synthetic | Persistent | Delivery team |
| Production | Real users | Real data, strict access | Persistent | Service owner |
| Recovery | Disaster recovery | Restored or replicated production data | Standby or activated | Reliability owner |
| Sandbox | Experiments and demos | Synthetic or public data | Bounded | Requesting team |

If a class has no owner it drifts. If it has no data rule, production data eventually appears there.

## Isolation boundaries

A different hostname is not a separate environment. For each boundary, record whether it is shared or isolated: configuration, data, credentials, identity and network, plus failure domain and observability labels. `devops-environments` owns the parity matrix, configuration precedence, secret-reference mechanics and drift detection; this reference keeps only the questions that decide whether a lower environment can reach production authority. Two environments on one host also share disk, memory and restart behavior, and mixed logs hide which one failed.

## Data rules

- Production data is authoritative and belongs to production. Lower environments do not receive copies by default.
- When a realistic shape is needed, prefer synthetic generation, then a sanitized subset produced by an approved job with recorded provenance and retention.
- Never copy production secrets, signing keys, session tokens or customer exports into a lower environment "temporarily".
- Give every lower environment a reset path. Fixtures that cannot be rebuilt become accidental production data.
- Keep production backups out of lower environments; a restored copy is production data with production sensitivity.
- Classify exports and query results. An admin tool that can read production is a production surface even when it runs on a laptop.

If production material has already reached a lower environment: stop, revoke and rotate credentials, purge the data under policy, notify the owner, and record what was exposed. Do not print the value while investigating.

## Identity and credentials

- Human access: separate roles per environment, SSO and MFA for production, least privilege for staging, break-glass recorded.
- Workload access: federated short-lived credentials, not stored cloud keys. Bind trust to repository, branch and environment claims where the platform supports it.
- CI jobs that run untrusted pull-request code must not receive production identity. Keep build, test and deploy jobs separate, with the production token issued only to the protected deploy job.
- Secret references are scoped to one workload and one environment. A reference that resolves everywhere is a shared credential in disguise.
- Rotate on a schedule and after any suspected exposure. Record the owner and the consumers, never the value.

## Network topology

- Lower environments should not have a default route to production. Explicitly deny, then allow only the calls the design needs.
- Private management networks change reachability, not authentication. An admin panel still needs authentication, authorization, TLS, audit and rate limiting.
- Prefer private endpoints and separate DNS zones. Watch for split-horizon DNS and overlapping CIDRs when environments connect.
- Record which environment may call which, and test the negative direction from a lower environment.

## Protected environments

Protection is authorization over who may deploy, not secrecy of the environment.

- Require reviewers for production, and prevent self-review where the platform allows.
- Restrict which branches and tags may deploy.
- Add wait timers or freeze windows for risky periods.
- Disable administrator bypass or record who retains it and why.
- Keep environment secrets scoped to the environment, and note that a job can create an environment by referencing it while only an administrator can configure protection.
- Plan limits apply: protection features differ by platform, plan and repository visibility. Verify the detected tier.

## Verification

- Render each environment's configuration and diff non-secret keys.
- Attempt a negative access test: a lower-environment identity against a production endpoint must fail.
- List secret names and scopes; never print values.
- Confirm the data source for each environment from the application's effective configuration, not from documentation.
- Record the result per boundary: isolated, shared with justification, or unverified.
