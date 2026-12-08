---
name: spring-boot-security
description: "Use for securing a Spring Boot application with Spring Security: the SecurityFilterChain and HttpSecurity lambda DSL, authentication mechanisms (form, basic, session, stateless JWT resource server, OAuth2/OIDC login), authorization rules at the request and method level, CSRF and CORS, session versus stateless policy, password encoding, and secret handling for signing keys and client credentials. Activates when a permit-all rule is too broad, a token is trusted without verification, a CSRF-protected form breaks, or a password or key is stored or logged insecurely."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: spring-boot
  category: backend
  kind: capability
---

# Spring Boot security

## Purpose and activation

Own the security configuration of a Spring Boot service: the filter chain that authenticates and authorizes every request, the mechanisms that establish identity, the rules that decide access, the policy for sessions and tokens, and the handling of passwords and signing material. The recurring defects are configuration defects: a `permitAll()` on a path that also matches an admin route, a JWT accepted because a library parsed it without checking issuer or audience, CSRF disabled for a cookie-authenticated app, `hasRole` used where an authority name was meant, method security assumed but never enabled, or a password hash logged in a request dump.

The outcome is an explicit chain order, a named authentication mechanism, authorization rules at the resource, a justified CSRF/CORS/session policy, and secrets that are neither committed nor logged.

Activate when:

- a `SecurityFilterChain` is being written, split or debugged;
- login, session, JWT, OIDC or OAuth2 resource-server behavior is in scope;
- authorization rules, roles, authorities or method security need review;
- CSRF, CORS, security headers, session fixation or logout behavior is the question;
- password encoding or credential storage is involved;
- a signing key, client secret or token is stored, injected or logged;
- an endpoint (including actuator) may be over- or under-protected.

Deactivate once the task is data access (`spring-boot-data`), operations/actuator wiring (`spring-boot-operations`), or the web contract (`spring-boot-web`). Identity protocol design belongs to `authentication-*`; this skill applies it.

Version anchor, verified on 2026-12-08: Spring Boot 4.2.0 (released 2026-11-19) requires Java 17 and supports up to Java 27, on Spring Framework 7.1.0 or newer. Spring Security 7.2.0 (released 2026-11-20) is the current line; 7.1 and 7.0 are also supported, and 7.0 reaches open-source end of life on 2026-12-31. Spring Security 6.x projects are on an older generation with a different baseline. These are orientation points: discover the installed versions from the build file before quoting an API.

## When not to use

- **OAuth2/OIDC flow design, PKCE, token lifetimes or provider registration**: use `authentication-oauth-oidc`; this skill configures the client or resource server.
- **Session semantics, cookie flags or token revocation design**: use `authentication-sessions`.
- **Authorization policy modelling, roles and tenants**: use `authentication-authorization`; this skill enforces the policy.
- **Secret lifecycle, rotation, scanners and redaction design**: use `security-secrets`; this skill covers where Spring configuration touches them.
- **General threat modelling or a security audit**: use `security`, `security-secure-design` or `security-auditing`.
- **Persistence-layer authorization (row filters, tenancy in queries)**: use `spring-boot-data` plus `authentication-authorization`.
- **Actuator endpoint exposure and probes**: use `spring-boot-operations`; securing them is shared here.
- **A framework-independent contract question**: use `spring-boot-web` or `api-design`.

## Project discovery

Record evidence; a memory of "the default security config" is not evidence.

| Area | Evidence to collect |
|---|---|
| Versions | Spring Boot, Spring Security, Spring Framework, JDK from the build file and startup banner |
| Chains | How many `SecurityFilterChain` beans, their `@Order`/matchers, which paths each covers |
| Mechanisms | Form login, HTTP basic, session, JWT resource server, OAuth2 client/OIDC login, custom filter, LDAP, SAML |
| Session policy | `SessionCreationPolicy`, cookie flags, session store (in-memory, JDBC, Redis), fixation protection, concurrent sessions |
| Authorization | `authorizeHttpRequests` rules, `requestMatchers` order, roles versus authorities, method security enabled or not |
| Tokens | Issuer, audience, signature keys (JWK set), expiry/clock skew, claim-to-authority mapping, token storage |
| CSRF/CORS | CSRF enabled or ignored and for which paths; CORS source and allowed origins/methods/credentials |
| Headers | Default header set, HSTS, frame options, content-security-policy |
| Passwords | Encoder type, delegating prefix, where hashing happens, whether `{noop}` exists |
| Secrets | Where signing keys, client secrets and database credentials come from; whether any appear in git or logs |
| Actuator | Is the management surface covered by a chain, and by which rules |
| Acceptance | The observable check: an anonymous request is 401, a wrong-role request is 403, a wrong-audience token is rejected, no secret in logs |

```bash
./mvnw -q dependency:tree -Dincludes=org.springframework.security,org.springframework.boot  # or gradle dependencies
rg -n "SecurityFilterChain|HttpSecurity|authorizeHttpRequests|requestMatchers|permitAll|hasRole|hasAuthority|csrf|cors|sessionManagement|oauth2|PasswordEncoder|@EnableMethodSecurity|@PreAuthorize" src/main
```

If the mechanism, the chain layout or the token issuer cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** Which caller must be able to do what, and which must be denied, and how that is observed (401, 403, rejected token).
2. **Inventory the chains.** Order, matchers, mechanisms and the session policy of each. Map every public path to a rule.
3. **Trace one authenticated request** from the entry point through the filters to the controller and the resource check.
4. **Classify the change.** Authentication mechanism, authorization rule, transport protection (CSRF/CORS/headers), session/token policy, credential handling or secret storage.
5. **Apply the smallest correct change** in the chain's lambda DSL, preserving the order and the matchers that already work.
6. **Verify both directions.** The allowed caller succeeds; the anonymous, wrong-role and wrong-tenant callers fail for the right reason.
7. **Check secrets.** No key, password or token in source, config committed to git, logs or error responses.
8. **Report.** Versions, chain layout, mechanism, rules, policy decisions, evidence run, and residual risk.

### Decision points

| Question | Default direction | Escape hatch |
|---|---|---|
| Session or stateless? | Stateless JWT/OIDC for APIs; session for server-rendered forms | Hybrid only with a clear reason and a shared session store for replicas |
| CSRF? | Keep it for cookie/session auth | Disable only for a stateless, non-cookie API, and say why |
| Role or authority? | Authority for fine-grained; role for coarse groups | `hasRole` adds the `ROLE_` prefix; do not mix conventions |
| Where to authorize? | Request matchers for coarse gates, method security and resource checks for fine-grained | Never UI-only |
| JWT verification? | Verify signature, issuer, audience, expiry via a resource server | A custom filter must do all four explicitly |
| Password encoder? | A strong adaptive hash (bcrypt, Argon2, PBKDF2) via a delegating encoder | Never plaintext; `{noop}` only in throwaway tests |
| Secrets? | Injected at runtime from a managed store | Never a committed default |

## Correctness, security and operations

**Filter chain order.** Spring Security is a chain of filters. `requestMatchers` are evaluated in order and the first match wins, so a broad `permitAll()` before a specific rule opens everything after it. Multiple `SecurityFilterChain` beans are matched in `@Order`; the more specific chain must come first. `securityMatcher` scopes a chain to a path pattern.

**DSL generation.** Spring Security 6+ uses the lambda DSL, and Spring Security 7 removes the deprecated non-lambda forms: `authorizeRequests`, `antMatchers`/`mvcMatchers` and `and()` are gone. Use `authorizeHttpRequests(auth -> ...)`, `requestMatchers(...)`, `csrf(...)`, `cors(...)`, `sessionManagement(...)`, `oauth2ResourceServer(...)` and `Customizer.withDefaults()`.

**Authentication.** Establish identity with a supported mechanism: form login, HTTP basic, a `UserDetailsService`, an `AuthenticationManager`, an OAuth2/OIDC login, or a JWT resource server. A hand-written filter that parses a token must verify signature, issuer, audience and expiry, and must build an `Authentication` with the right authorities; the built-in resource server already does this.

**Authorization.** Coarse request rules (`authorizeHttpRequests`) are a gate, not the whole policy. Enforce object ownership at the resource: a role check that any user with `ROLE_USER` can read any order is broken object-level authorization. Use `@EnableMethodSecurity` with `@PreAuthorize`/`@PostAuthorize` for method-level rules and `@PreFilter`/`@PostFilter` sparingly (they filter in memory). `hasRole('ADMIN')` checks authority `ROLE_ADMIN`; `hasAuthority('ADMIN')` checks `ADMIN`.

**CSRF and CORS.** CSRF protects cookie/session-authenticated state-changing requests; keep it and include the token in forms or the SPA header repository. Disabling it is defensible only for a stateless API that authenticates with a bearer token and no cookies. CORS is a browser policy, not server authorization: configure a `CorsConfigurationSource` with explicit origins/methods/headers, and be careful with `allowCredentials(true)`, which forbids `*` origins.

**Sessions and tokens.** `SessionCreationPolicy.STATELESS` for token APIs; otherwise replicas need a shared session store (Spring Session JDBC/Redis) because in-memory sessions do not survive a second instance. Stateless JWT avoids server session state but cannot be revoked before expiry without a denylist or short lifetimes plus refresh rotation. Session fixation protection and cookie flags (`HttpOnly`, `Secure`, `SameSite`) are not optional.

**Password encoding.** Never store or compare plaintext. Use a `PasswordEncoder` from `PasswordEncoderFactories.createDelegatingPasswordEncoder()`, which stores an algorithm id prefix such as `{bcrypt}` and lets you migrate algorithms on login. bcrypt, Argon2 and PBKDF2 are acceptable; MD5/SHA-1 are not. Hash in one place (the user service), verify with `matches`, and never log the raw or hashed value.

**Secrets.** Signing keys, client secrets and keystores are secrets: inject at runtime, keep out of git and images, rotate with overlap, and redact from logs. A committed `jwt.secret` default in `application.yml` is a vulnerability, not a convenience. Validate that the key is present and non-default at startup.

**Headers and actuator.** Spring Security adds a default header set (cache control, frame options, HSTS over HTTPS, etc.). Do not disable it wholesale. Secure the management surface with a dedicated chain before the application chain; expose only health publicly.

**Version-dependent advice.** The `jakarta.*` namespace applies from Boot 3. Spring Security 7 removes 6.x-deprecated APIs and may change defaults; confirm the exact DSL and defaults against the installed reference before quoting them.

## Failure modes and recovery

- **Permit-all before a specific rule.** A public matcher shadows an admin path. Order specific rules first; test the admin path anonymously.
- **Token trusted without verification.** A custom filter decodes without checking signature/issuer/audience. Use the resource server or implement all checks; test a token with the wrong audience.
- **CSRF disabled for cookie auth.** A state-changing request is forgeable. Re-enable CSRF and use the token repository.
- **CORS as authorization.** A permissive origin is treated as a security control. Keep server-side authorization; CORS only decides what the browser may read.
- **Role/authority confusion.** `hasRole('USER')` never matches an authority named `USER`. Pick one convention and test both allow and deny.
- **Method security not enabled.** `@PreAuthorize` is silently ignored without `@EnableMethodSecurity`. Test that a denied call is actually denied.
- **Object-level authorization missing.** Any authenticated user reads another tenant's row. Check ownership at the resource and add a cross-tenant test.
- **Session on replicas.** Login works on one instance and not another. Move sessions to a shared store or go stateless.
- **Weak or plaintext password storage.** A legacy column holds `{noop}` or MD5. Rehash on next login with a delegating encoder.
- **Secret in config or logs.** A committed default key or a logged token. Remove it, rotate it, and treat the old value as compromised.
- **Over-broad actuator.** `env`/`heapdump` public. Restrict and authorize.

Recovery: if a credential leaked, revoke and rotate first, then fix the code; do not rewrite history as the first action. If a token policy is wrong, shorten lifetimes and reject the bad tokens at the resource server.

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
./mvnw -q test
# with the app running:
curl -s -o /dev/null -w '%{http_code}\n' localhost:8080/orders          # expect 401 anonymous
curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $TOKEN" localhost:8080/admin  # expect 403 for a non-admin
```

Add task-specific evidence:

- an anonymous request to every protected path returns 401 (not 200 or 500);
- a wrong-role request returns 403, and a wrong-tenant request is denied at the resource;
- a token with a wrong audience, wrong issuer or expired is rejected;
- a CSRF-protected POST without the token is rejected when CSRF is enabled;
- a password round-trip test: encode, verify, and reject the wrong password;
- a grep of logs and config for secrets returns nothing;
- the method-security test proves a denied invocation throws, not silently proceeds.

Complete when versions are recorded; the chain order and matchers are listed; the mechanism and session policy are named; authorization is enforced at the resource; CSRF/CORS decisions are justified; password encoding and secret injection are verified; and checks run are reported with results while unrun checks are labeled.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- `spring-boot`, `spring-boot-architecture`, `spring-boot-web` — bootstrap, beans/profiles and the web layer the chain protects.
- `spring-boot-operations` — actuator exposure; its security is configured here.
- `spring-boot-data` — data-access authorization and tenant scoping in queries.
- `authentication`, `authentication-oauth-oidc`, `authentication-service-auth`, `authentication-credentials`, `authentication-sessions`, `authentication-authorization` — identity protocol, token, credential and policy design this skill applies.
- `security`, `security-secrets`, `security-secure-design`, `security-auditing` — threat model, secret lifecycle, design and review.
- `backend`, `backend-http-api` — transport and API conventions.
- `testing`, `testing-integration` — test harness for security slices and Testcontainers.
- `java` (planned) — language behavior; record the gap.

## External recommendations

None. Spring Security's reference and the identity-protocol skills are the authority; no external skill is required, bundled or silently applied. First-party fallback: this skill, its references and the `authentication-*` and `security-*` skills above.

## Sources

- Spring Security project page, 7.2.0. https://spring.io/projects/spring-security — accessed 2026-12-08.
- Spring Boot 4.2.0, *System Requirements* (Java 17–27, Spring Framework 7.1.0+). https://docs.spring.io/spring-boot/system-requirements.html — accessed 2026-12-08.
- Spring Boot project page, 4.2.0. https://spring.io/projects/spring-boot — accessed 2026-12-08.
- Spring Security reference (servlet configuration, authentication, authorization, OAuth2). https://docs.spring.io/spring-security/reference/ — accessed 2026-12-08.
- Spring Boot, *Spring Security* reference. https://docs.spring.io/spring-boot/reference/web/spring-security.html — accessed 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Filter chain](references/filter-chain.md) | Writing, ordering or debugging `SecurityFilterChain` beans, matchers, headers, exception handling or session policy |
| [Authentication](references/authentication.md) | Choosing form/basic/session/JWT/OIDC, verifying tokens, mapping claims to authorities, or encoding passwords |
| [Authorization and secrets](references/authorization-and-secrets.md) | Writing request and method rules, object-level checks, CSRF/CORS policy, or handling signing keys and client secrets |
| [Failure modes](references/failure-modes.md) | A security symptom needs a cause, a detection method and a safe recovery |
| [Sources](references/sources.md) | Confirming a version, API or default behind a claim, or recording review evidence |
