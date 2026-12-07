# Source review checklist

Review by category, not file by file. For each category, record what you examined, what you found and what you could not see. Version-dependent behavior must be confirmed in the installed version.

## 1. Secrets and credentials

Look for:

- Private-key headers, cloud access keys, API tokens, webhook signing secrets, database URLs with passwords, basic-auth headers.
- Long random strings in source, tests, fixtures, documentation, example env files and CI configuration.
- Secrets in build output, container layers, client bundles, source maps and error reports.
- Credentials passed as command-line arguments or written to logs.

Evidence: file and line, credential type, and the scope of the surrounding file. Never the value. Note whether the file is committed, shipped or reachable by an untrusted reader.

If a live credential is found, stop and notify the owner. Rotate before further use; do not test validity.

## 2. Dependencies and build inputs

Look for:

- A missing or uncommitted lockfile, or a lockfile that disagrees with the manifest.
- Audit results by severity, with the command and date.
- Packages that are unmaintained, typosquatted, or installed from a non-default registry.
- CI actions and build images referenced by mutable tags or branches.
- Install scripts, postinstall hooks and native builds from untrusted sources.
- Artifacts without a traceable commit or trusted builder.

Evidence: package name and version, advisory identifier if any, the reachable code path, and whether a fixed version exists.

## 3. Authentication and authorization

Look for:

- Routes, handlers, server actions, jobs, webhooks and graph resolvers with no authentication check.
- Object-level checks that compare the requested ID with the session, or only check that a user is logged in.
- Role checks performed client-side, from a client-supplied role, or from an unverified token claim.
- Admin routes reachable with an ordinary session; impersonation without an audit record.
- Authorization implemented in a page or component but not in the API or action it calls.
- Multi-tenant queries without a tenant predicate in the data layer.
- Password reset, invite and email-change flows with weak token binding or reuse.
- Logout that clears the client cookie but not the server session.

Evidence: the route, the missing or flawed check, a traced request from a second principal, and the data reached.

## 4. Input, output and injection

Look for:

- String-built SQL, NoSQL operators from request data, ORM raw fragments, dynamic identifiers.
- Shell commands built from input, `eval`, dynamic `Function`, template evaluation, unsafe deserialization.
- HTML rendered from user input: `innerHTML`, `dangerouslySetInnerHTML`, template auto-escaping disabled, markdown renderers with raw HTML.
- Redirects and forwards using user-supplied targets; header injection through CRLF.
- Path construction from input without normalization and containment checks.
- XML external entities, YAML unsafe loading, CSV formula injection, log injection.
- Validation applied only in the browser, or only on some fields; mass assignment of privileged fields.

Evidence: source, sink, transformation in between, and the reachable route. A marker string in each rendering context is good proof.

## 5. Files and uploads

Look for:

- Upload type and size checks based on extension or client-supplied content type only.
- Files stored under the web root or served with an attacker-controlled content type.
- Path traversal in download, delete or rename operations.
- Image or document processing with dangerous parsers or unbounded resources.
- Archive extraction without entry-count, size and path checks (zip-slip).

Evidence: the handler, the storage path, and whether the file can be executed or served as HTML.

## 6. Outbound requests and integrations

Look for:

- User-supplied URLs fetched server-side without scheme and host allow-listing (SSRF).
- Webhook verification skipped, optional or using a non-constant-time comparison.
- Third-party responses trusted without validation.
- Internal metadata endpoints reachable from application hosts.
- Redirects followed automatically to internal addresses.

Evidence: the fetch call, the control that is missing, and whether an internal address is reachable in the deployed network.

## 7. Session, transport and browser controls

Look for:

- Cookie flags (`HttpOnly`, `Secure`, `SameSite`), prefix conventions and scope.
- Session fixation, rotation on login and privilege change, idle and absolute expiry.
- CSRF protection on state-changing requests, including JSON and form posts.
- CORS: wildcard origin with credentials, reflected origin, permissive methods and headers.
- CSP: absent, report-only in production, or containing `unsafe-inline`/`unsafe-eval` where it matters.
- `X-Content-Type-Options`, frame ancestors, HSTS and referrer policy.
- TLS verification disabled in any client; weak protocol or cipher configuration.

Evidence: the effective response headers or client configuration from a staged environment, plus the code that sets them.

## 8. Cryptography and data protection

Look for:

- Custom crypto, static IVs or nonces, reused keystreams, ECB mode.
- Fast password hashes, missing salt, low iteration or memory parameters.
- Keys embedded in code, derived from passwords without a KDF, or shared across environments.
- Sensitive data stored unencrypted where the platform expects encryption at rest.
- Randomness from a non-cryptographic source for tokens or identifiers.
- Comparison of secrets with non-constant-time equality.

Evidence: the algorithm and parameters, the call site, and the data protected. Recommend a vetted library rather than a custom construction.

## 9. Logging, errors and privacy

Look for:

- Passwords, tokens, session IDs, authorization headers, full request bodies on auth routes, payment data or personal data in logs.
- Stack traces, SQL errors or internal paths returned to clients.
- Debug mode, verbose errors or admin consoles enabled in production configuration.
- Security events that are not recorded: failed logins, permission denials, admin actions, exports.
- Logs shipped to a third party without a data-processing basis.

Evidence: the log statement or error handler and a sample line with sensitive values redacted.

## 10. Delivery and infrastructure

Look for:

- CI workflows with broad write tokens, untrusted pull-request code executed with secrets, or mutable action references.
- Production deploy authority available to any contributor; missing environment protection.
- Infrastructure state and console changes without review; public buckets; permissive security groups; broad IAM roles.
- Backups without encryption, access control or a tested restore.
- Feature flags and debug endpoints left enabled.

Evidence: the workflow, role or resource definition and the effective permission. Distinguish declared configuration from observed state.

## Coverage note

State which categories were reviewed in depth, which were sampled, and which were not reviewed. "No findings" over an unexamined category is not a clean result. If the audit could not run a tool, say which and why, and what risk the gap leaves.
