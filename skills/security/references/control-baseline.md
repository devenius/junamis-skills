# Control baseline by surface

Use this as a starting point, not a certification checklist. Select only the rows that match the discovered surface, then tie each selected control to a threat and an evidence item. Framework defaults change between major versions; verify the behavior of the installed version rather than assuming a row is handled.

## How to read a row

- **Minimum control** is the baseline for a normal-risk system handling ordinary business data.
- **Raise it when** describes conditions that justify a stronger control, such as regulated data, multi-tenancy or internet exposure.
- **Common failure** is the way the control is usually lost in practice.
- **Prove it** points to the verification family; exact commands belong in [verification.md](verification.md).

## Identity and session

| Minimum control | Raise it when | Common failure | Prove it |
|---|---|---|---|
| Passwords hashed with a current memory-hard or adaptive algorithm and per-user salt | Credential-stuffing exposure, admin accounts | Fast hash, global salt, or custom scheme | Inspect the hashing call and parameters; test a known hash |
| Session identifiers random, high-entropy, server-validated, rotated on privilege change | Long-lived sessions, sensitive operations | ID accepted without server-side state, never rotated | Replay and rotation tests in staging |
| Cookies `HttpOnly`, `Secure`, `SameSite` set explicitly | Cross-site flows, embedded contexts | Relying on a framework default that differs by version | Read `Set-Cookie` from a staged response |
| Session and token expiry, idle timeout and revocation path | Admin or high-value accounts | Logout clears the cookie only; token stays valid | Revoke, then replay the old credential |
| MFA available for privileged and remote access | Admin, finance, production access | MFA enforced in the UI but not the API | Call the API directly with a password-only session |

Do not design the role model here; use `authentication-authorization`.

## Authorization

| Minimum control | Raise it when | Common failure | Prove it |
|---|---|---|---|
| Every route, handler, job and server action checks authentication and object-level permission | Any per-user or per-tenant data | Check on the page, missing on the API or action | Test the same object as owner and as another tenant |
| Deny by default; new endpoints start closed | Large or fast-moving API surface | Allow-list drift, forgotten internal route | Enumerate routes and check the default |
| Authorization decided server-side from the session, never from client-supplied role or tenant IDs | Multi-tenant systems | Trusting a hidden form field or JWT claim without verification | Tamper with the client value and confirm denial |
| Privileged operations separated and audited | Admin panels, impersonation, exports | Same endpoint toggled by a client flag | Compare admin and non-admin calls and audit records |

## Input and output

| Minimum control | Raise it when | Common failure | Prove it |
|---|---|---|---|
| Validate type, shape, size and range at the trust boundary | Public or partner APIs, file upload | Validation only in the browser | Send malformed and oversized payloads |
| Parameterize every database query; no string-built SQL | Any dynamic query | "Safe" concatenation with quoting helpers | Trace query construction; test a quote-bearing value |
| Encode output for its sink (HTML, attribute, URL, JS, CSS) | Rich content, user profiles | Escaping at input instead of output, or `innerHTML` with user data | Inject a marker and inspect the rendered context |
| Allow-list URL schemes and hosts for outbound fetches | Webhooks, previews, imports | Fetching any user-supplied URL (SSRF) | Point at an internal address in a lab network and confirm refusal |
| Limit and type-check file uploads; store outside the web root | Public upload | Trusting the extension or content type alone | Upload a mismatched type and a path-traversal name |
| Deserialize only expected types with a safe parser | Any untrusted serialized data | Native object deserialization of request data | Search for unsafe deserializers and test a crafted payload locally |

## Secrets and configuration

| Minimum control | Raise it when | Common failure | Prove it |
|---|---|---|---|
| Secrets injected at runtime, never committed or baked into images | Any deployed service | A "temporary" key in a config file or test fixture | Scan the changed scope and the image layers |
| Least-privilege credentials per service and environment | Cloud, database, third-party APIs | One broad token shared by all services | Inspect the credential's effective permissions |
| Rotation path and owner for each credential class | Long-lived or high-value keys | No documented rotation, or rotation never tested | Rotate one non-production credential and observe |
| Debug, verbose errors and admin consoles disabled in production | Internet-facing deployments | Framework debug page left on after a rushed deploy | Request a failing route and inspect the response |
| TLS verification enabled on every outbound client | Internal service calls too | Disabled "temporarily" for a self-signed cert | Search for disabled verification and test the client |

Detailed secret handling belongs to `security-secrets`.

## Logging, monitoring and error handling

| Minimum control | Raise it when | Common failure | Prove it |
|---|---|---|---|
| No passwords, tokens, session IDs, full auth bodies or payment data in logs | Any auth or payment path | Request-body logging at debug level | Trigger the path in staging and read the log line |
| Security events recorded: auth failures, permission denials, admin actions, config changes | Regulated or multi-tenant systems | Only application errors are logged | Perform a denied action and confirm an event |
| Errors returned to clients are generic; detail stays server-side | Public APIs | Stack traces or SQL errors in the response | Force an error and read the body |
| Alerts exist for repeated denials, credential failures and anomalous export volume | High-value data | Logs collected but never reviewed | Confirm the alert rule and a test firing |

## Delivery and infrastructure

| Minimum control | Raise it when | Common failure | Prove it |
|---|---|---|---|
| CI workflows pinned to immutable references and least-privilege tokens | Public repositories, release pipelines | Floating tags and broad write tokens | Read the workflow permissions and pins |
| Build artifacts traceable to a commit and a trusted builder | Distributed releases | Manual uploads with no provenance | Compare artifact metadata with the source commit |
| Production deploy authority separated from normal development | Customer-facing systems | Any contributor can deploy | Inspect environment protection and credentials |
| Backups encrypted, access-controlled and restore-tested | Any durable data | Backups exist but were never restored | Restore into an isolated environment and verify |
| Infrastructure changes reviewed and reversible | Network, IAM, data stores | Console changes with no record | Compare declared state with actual state |

Supply-chain depth belongs to `security-supply-chain`.

## Choosing a strength

Match the control strength to impact, not to effort:

- **Ordinary business data, internal system:** baseline controls with automated tests where cheap.
- **Personal, financial or health data, or multi-tenant isolation:** baseline plus explicit object-level authorization tests, stronger session controls, audit trails and retention rules.
- **Internet-facing privileged surface or safety-critical action:** baseline plus independent review, staged rollout, rate limiting, anomaly alerting and a rehearsed rollback.

If a control cannot be implemented in the current architecture, record it as a residual risk with an owner, a compensating control and a review date. Do not mark it "accepted" without the owner's decision.
