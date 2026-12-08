# Authorization and secrets

## When to load this reference

Load when writing request or method authorization rules, object-level checks, CSRF/CORS policy, or handling signing keys and client secrets in a Spring Boot app.

## Request-level authorization

```java
http.authorizeHttpRequests(auth -> auth
    .requestMatchers("/actuator/health", "/actuator/health/**").permitAll()
    .requestMatchers(HttpMethod.GET, "/api/public/**").permitAll()
    .requestMatchers("/api/admin/**").hasRole("ADMIN")
    .anyRequest().authenticated());
```

- Rules are ordered and first-match-wins; put the most specific first and end with `anyRequest()`.
- `permitAll()` is a decision, not a default. Every public path should be intentional and tested anonymously.
- `authenticated()` means "logged in", not "allowed" — object-level authorization is still required.

## Roles versus authorities

- `hasRole('ADMIN')` matches authority `ROLE_ADMIN` (it adds the prefix); `hasAuthority('ADMIN')` matches exactly `ADMIN`.
- Pick one convention for the whole app and document it. Mixing produces rules that never match.
- Authorities should come from a trusted source (your user store or verified token claims), never from a client header.

## Method security

```java
@EnableMethodSecurity
class MethodSecurityConfig {}

@PreAuthorize("hasRole('ADMIN') or #userId == authentication.name")
public OrderDto findOrder(String userId, long orderId) { ... }
```

- `@EnableMethodSecurity` is required; without it `@PreAuthorize` is silently ignored.
- `@PostAuthorize` can check the returned object (e.g., ownership); it runs after the method, so the query already loaded the row.
- `@PreFilter`/`@PostFilter` filter collections in memory; avoid them on large results.
- Do not rely on method security alone for tenant isolation if a query can return another tenant's row; filter in the query as well.

## Object-level authorization (the common gap)

- A role check answers "can this kind of user do this", not "can this user touch this row".
- Always check ownership or tenant at the layer that can see the data, and prefer a query that cannot return another tenant's row (`where tenant_id = :tenant`).
- Write a cross-tenant test: user A requests user B's id and gets 404/403, not the row.

## CSRF

- CSRF protects cookie/session-authenticated state-changing requests. Keep it on for form/session apps.
- For server-rendered forms, include the token; for a SPA with cookies, use `CookieCsrfTokenRepository.withHttpOnlyFalse()` plus the header.
- Disable it only for a stateless API that authenticates with a bearer token and sets no cookies, and state that reason in the code or review.
- `csrf(csrf -> csrf.ignoringRequestMatchers(...))` narrows the exception; prefer that to a blanket disable.

## CORS

- CORS is a browser read policy, not server authorization. A permissive CORS config does not make an endpoint safe.
- Define a `CorsConfigurationSource` with explicit origins, methods, headers and `allowCredentials`.
- `allowCredentials(true)` cannot combine with `allowedOrigins("*")`; use explicit origins.
- Enable it in the chain with `cors(Customizer.withDefaults())` so the source is applied.

## Actuator and management surface

- Give actuator its own chain, ordered first, matching `/actuator/**`.
- Expose health (and probes) publicly at most; everything else needs authentication and usually an internal port.
- `env`, `configprops`, `heapdump`, `threaddump` and `shutdown` are sensitive; never public.

## Secrets in a Spring Boot app

- No default values for `jwt.secret`, `client-secret`, database passwords or keystore passwords in committed config. Fail startup if they are missing.
- Inject from environment or a mounted secret file; never bake into the image.
- Reference by name in `application.yml` (`${JWT_SIGNING_KEY}`), with no fallback.
- Rotate signing keys with overlap: publish a key set with `kid`, sign with the new key, accept the old during the window, then retire.
- Redact token, authorization header, cookie and password fields from logs. A request logger that prints headers leaks credentials.
- Treat a leaked key as compromised: revoke, rotate, check access logs, then clean up.

## Verification

- Anonymous, wrong-role, wrong-tenant and correct-caller tests for every protected rule.
- A method-security test that a denied invocation throws.
- A CSRF test: POST without the token fails when enabled.
- A CORS test: a disallowed origin gets no `Access-Control-Allow-Origin`.
- A grep of source, config and logs for secret-like values returns nothing.
