# Authentication

## When to load this reference

Load when choosing or debugging an authentication mechanism, verifying tokens, mapping claims to authorities, or encoding passwords.

## Mechanisms

| Mechanism | State | Best for | Watch |
|---|---|---|---|
| Form login + session | Server session | Server-rendered web apps | CSRF, session store for replicas, fixation protection |
| HTTP basic | Credentials each request | Internal tools, actuator, tests | Always TLS; no logout semantics |
| Stateless JWT resource server | No server session | APIs called by SPA/mobile/services | Verification, revocation, short lifetimes |
| OAuth2/OIDC login | Server session or client token | "Sign in with provider" for users | Scopes vs roles, token storage, CSRF |
| Custom filter | You decide | A protocol not covered | You must verify everything the framework would |

## Users and authentication manager

- `UserDetailsService` loads a user; `PasswordEncoder` verifies it; `AuthenticationManager`/`DaoAuthenticationProvider` orchestrates.
- Return a small `UserDetails` with authorities and no secret fields beyond the hash.
- A custom `AuthenticationProvider` is justified for a non-standard credential; otherwise use the built-in.
- Avoid revealing whether a username exists (timing and message uniformity).

## Password encoding

```java
@Bean
PasswordEncoder passwordEncoder() {
    return PasswordEncoderFactories.createDelegatingPasswordEncoder();
}
```

- The delegating encoder stores an algorithm id prefix (`{bcrypt}`, `{argon2}`, ...) so you can change algorithms and rehash on next successful login.
- bcrypt, Argon2, PBKDF2, scrypt are acceptable adaptive hashes. MD5/SHA-1/plaintext are not.
- `{noop}` exists for tests and legacy migration only; never in production data.
- Hash in exactly one place, verify with `matches`, and never log raw or hashed passwords.
- Tune cost to your hardware and measure login latency; a cost that is too high is a denial-of-service vector.

## Stateless JWT (resource server)

```java
http.oauth2ResourceServer(o -> o.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthConverter())));
```

```yaml
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://issuer.example.com
          # or jwk-set-uri when the issuer metadata is unreachable at startup
```

- The resource server verifies signature against the JWK set, issuer, expiry and (depending on configuration) audience. Do not decode without verification.
- Map claims to authorities explicitly with a `JwtAuthenticationConverter` and `JwtGrantedAuthoritiesConverter`; the default prefix is `SCOPE_`, so `hasRole` will not match `scope`.
- Check `aud` when the issuer serves multiple APIs; a valid token for another audience must be rejected.
- JWT is signed, not encrypted: never put secrets in claims. Keep lifetimes short and use refresh rotation; a denylist is the only way to revoke before expiry.
- Clock skew: allow a small, explicit leeway, not minutes.
- Do not accept `alg: none` or a token whose algorithm is not in the allowlist; the library handles this, a hand-written parser may not.

## OAuth2 / OIDC login (client)

```yaml
spring:
  security:
    oauth2:
      client:
        registration:
          provider-a:
            client-id: ${CLIENT_ID}
            client-secret: ${CLIENT_SECRET}
            scope: openid,profile,email
        provider:
          provider-a:
            issuer-uri: https://issuer.example.com
```

- `issuer-uri` discovers the authorization, token and JWK endpoints; pin or verify the issuer.
- Map the OIDC user to your own authorities after login (`OidcUserService` or a `Converter`); do not assume provider groups are your roles.
- Store the client secret in a secret store, not `application.yml` committed to git.
- PKCE is default for public clients; confidential clients still need TLS and secret protection.

## Sessions

- For session-based login, keep CSRF enabled, set `HttpOnly`, `Secure` and an appropriate `SameSite`, and use a shared session store for replicas.
- Concurrent-session control and remember-me are features with their own risks; enable deliberately.
- Logout must invalidate the session server-side, not only clear the cookie.

## Verification

- A correct credential authenticates; a wrong one is rejected with 401.
- A token with a wrong audience, issuer or expiry is rejected.
- The mapped authority matches the rule (`hasRole` vs `hasAuthority`).
- A password round-trip test encodes, verifies and rejects the wrong value.
