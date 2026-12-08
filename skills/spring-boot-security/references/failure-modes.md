# Failure modes: security

## When to load this reference

Load when a Spring Boot security symptom needs a cause, a detection method and a safe recovery.

| Failure | Detection | Recovery |
|---|---|---|
| Permit-all shadows a rule | An admin path is reachable anonymously | Order specific matchers first; add an anonymous test per protected path |
| Token trusted without verification | A token with a wrong audience or issuer is accepted | Use the resource server or verify signature, issuer, audience and expiry explicitly |
| Role/authority confusion | A rule never matches, or matches too much | Pick `hasRole` or `hasAuthority` consistently; test allow and deny |
| Method security not enabled | `@PreAuthorize` has no effect | Add `@EnableMethodSecurity`; assert a denied invocation throws |
| Missing object-level check | User A reads user B's row by id | Add ownership/tenant check in query and resource; cross-tenant test |
| CSRF disabled for cookie auth | A forged state-changing request succeeds | Re-enable CSRF, add the token repository; keep disable only for stateless bearer APIs |
| CORS mistaken for authz | A permissive origin is treated as protection | Keep server-side authorization; scope CORS to real origins |
| Session lost across replicas | Login works on one instance only | Shared session store (Spring Session) or stateless tokens |
| Weak password storage | `{noop}`, MD5/SHA-1 or plaintext in the user table | Delegating encoder, rehash on next login, rotate compromised credentials |
| Secret in config or logs | A committed `jwt.secret` default or logged token | Remove, rotate, redact, treat the old value as compromised |
| Public actuator | `/actuator/env` or `/heapdump` reachable | Dedicated chain, internal port, authorization |
| Over-broad token | A token for one API accepted by another | Validate audience; scope issuers per API |
| No revocation | A stolen JWT works until expiry | Short lifetimes plus refresh rotation, or a denylist |
| Deprecated DSL copied | `and()`/`authorizeRequests` do not compile on 7 | Rewrite with the lambda DSL; check the installed reference |
| Unverified claim | "It is secure" without a deny test | Mark `blocked`, name the missing test or environment |

## Live credential leak

Revoke and rotate first, check access logs for misuse, preserve non-secret evidence, then clean the repository. Do not paste the value into a ticket, log or chat.
