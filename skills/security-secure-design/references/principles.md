# Secure design principles as enforceable rules

## When to load this reference

Load when you must turn a principle such as deny-by-default or least privilege into a rule someone can implement and test, when a design claims a principle without an enforcement point, or when you need to explain the concrete failure that a violated principle permits.

A principle is not a control. "Least privilege" is a direction; "this worker gets a database role that can read only its tenant's rows and no other schema" is a rule. Write the rule so that a reviewer can point at the component, the credential, the check and the test.

## Principles, rules and violations

| Principle | Design rule to write | Violation signal | Evidence |
|---|---|---|---|
| Deny by default | Every request starts denied until a policy check allows a named subject, action and resource. Unknown tenant, role, environment or policy answer denies. | Allowlist is empty and the feature still works; missing value becomes `*` or `admin`. | Request with no claim is denied; empty allowlist denies. |
| Least privilege | Each workload, human and token gets only the operations and data needed for this task, for a bounded time. | One database role or cloud key serves every service and tenant. | Permission diff shows removed wildcards; cross-tenant read fails. |
| Complete mediation | Every access path to the resource calls the same enforcement point, including jobs, webhooks, CLI and support tools. | Middleware check on HTTP only; a worker trusts a queue message. | Direct data-layer call without the policy check is denied or impossible. |
| Economy of mechanism | Prefer one small, well-understood mechanism over several overlapping custom checks. | Three partial checks, none of which covers the job path. | One choke point with a test per entry path. |
| Separation of duties | The identity that requests a privileged change cannot also approve or execute it alone. | Same admin can create, approve and deploy a production change. | Approval required from a second principal; audit shows both. |
| Defense in depth | Independent controls protect the same asset at different layers, and each can fail without exposing it. | Tenant filter exists only in the UI; database accepts any tenant ID. | Bypassing one layer still leaves a denying layer. |
| Fail-safe defaults | On error, timeout or missing configuration, access and privilege are denied, not granted. | Policy timeout returns "allow"; signature check skips on network error. | Fault injection produces a denial and an alert. |
| Least common mechanism | Tenants and workloads do not share a writable cache, queue, temp directory or key unless isolation is proven. | Cache key omits tenant; shared `/tmp` carries uploads between jobs. | Cross-tenant cache probe returns a miss or denial. |
| Psychological acceptability | The secure path is the default path, and the unsafe path needs a visible, reviewed exception. | Developers must remember a manual header or a special deploy flag. | Default configuration is the secure one; exception is logged. |
| Open design | Security depends on keys and checks, not on hidden URLs, field names or client behavior. | Hidden admin route is the only protection. | Route discovery still yields a denied request. |
| Minimize attack surface | Disable unused ports, routes, parsers, features and debug endpoints in the deployed artifact. | Staging-only endpoint is reachable in production. | Deployed route and port inventory matches the approved set. |
| Secure by default | A new project, tenant or environment starts with authentication, least privilege, encryption and logging on. | New environment starts public and is "hardened later". | Provisioning test shows secure baseline with no manual step. |

## Writing the rule

For each principle you apply, record seven fields:

1. **Boundary.** The trust boundary crossed: user to API, service to service, tenant to tenant, build to runtime, operator to admin plane.
2. **Subject.** The principal: user, role, tenant, workload identity, build job or operator.
3. **Action and resource.** The operation and the exact data or capability it touches.
4. **Condition.** The tenant, ownership, approval, scope or time condition that must hold.
5. **Enforcement point.** The component that makes the decision, close to the data and on the server.
6. **Deny path.** The response when the condition is absent, false, unknown or the policy dependency is unavailable.
7. **Test.** The allowed case, the denied case and the missing-value case, with the environment named.

If any field is missing, the principle has not been translated. A rule that cannot name its enforcement point is documentation, not design.

## Worked examples

### Multi-tenant read path

Weak: "The API filters by tenant." Better: the tenant is derived from the authenticated principal, not from a request parameter; the data access layer uses a tenant-scoped credential or a row policy; a missing tenant claim aborts before the query; the cache key includes the tenant; a test requests another tenant's object and expects not-found rather than forbidden where existence itself is sensitive.

### Privileged admin action

Weak: "Only admins can delete a workspace." Better: the admin plane is separate from the tenant plane; the action requires a short-lived elevation scoped to one workspace; a second principal approves destructive actions; the audit record captures requester, approver, target, before-state and outcome; the elevation expires automatically; break-glass is available with a louder audit trail.

### Build-to-runtime boundary

Weak: "The registry is private." Better: the deploy gate verifies the artifact digest and provenance against the reviewed source commit; an unsigned or mismatched artifact is denied; the verification failure is visible to release engineering; the exception path is time-boxed and reviewed.

## Anti-patterns

| Anti-pattern | Why it fails | Replace with |
|---|---|---|
| Security by obscurity | Hidden routes and field names are discoverable, and insiders already know them | Authentication, authorization and complete mediation |
| Trusting the client | The UI can hide a button but cannot stop a direct request | Server-side decision at the data boundary |
| Checkbox compliance | Controls map to a standard but not to an asset or path | Threat-linked control with an owner and a test |
| Central policy with no local enforcement | The gateway is bypassed by jobs, internal callers or a new path | Enforcement at the resource owner, with the gateway as an additional layer |
| One shared privileged identity | A single credential compromise crosses every boundary | Scoped workload identity and per-tenant roles |
| Fail-open convenience | Availability pressure silently removes the control | Explicit fail-closed decision plus a bounded degraded mode |
| Over-isolation by default | Cost and operational burden cause teams to bypass the model | Isolation proportionate to data impact |

## Review checklist

- [ ] Each principle applied names a boundary, subject, action, resource, condition, enforcement point and test.
- [ ] Unknown or missing inputs deny; there is no implicit global or admin fallback.
- [ ] The enforcement point is server-side and covers jobs, webhooks, CLI and support tooling.
- [ ] Privileged actions have separation of duties, short-lived elevation and an audit record.
- [ ] Shared caches, queues, temp storage and keys are tenant- or workload-scoped.
- [ ] The design states what each isolation layer does not stop.
- [ ] Every claimed control has an allowed, denied and failure test.
- [ ] A principle that is only aspirational is labelled as such, not counted as a control.

## Sources

- NIST SP 800-160 Vol. 1 Rev. 1, *Engineering Trustworthy Secure Systems*, November 2022 — <https://csrc.nist.gov/pubs/sp/800/160/v1/r1/final>. Accessed 2026-12-07.
- NIST SP 800-207, *Zero Trust Architecture*, August 2020 — <https://csrc.nist.gov/pubs/sp/800/207/final>. Accessed 2026-12-07.
- OWASP ASVS 5.0.0, published 2025-05-30 — <https://owasp.org/www-project-application-security-verification-standard/>. Accessed 2026-12-07.
- Saltzer and Schroeder, *The Protection of Information in Computer Systems*, 1975 — <https://web.mit.edu/Saltzer/www/publications/protection/>. Accessed 2026-12-07.
- CWE-636, *Not Failing Securely*, CWE 5.0, updated 2026-10-28 — <https://cwe.mitre.org/data/definitions/636.html>. Accessed 2026-12-07.
- CWE-1188, *Initialization of a Resource with an Insecure Default*, CWE 5.0, updated 2026-10-28 — <https://cwe.mitre.org/data/definitions/1188.html>. Accessed 2026-12-07.
