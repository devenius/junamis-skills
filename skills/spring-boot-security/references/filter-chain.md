# Filter chain

## When to load this reference

Load when writing, ordering or debugging `SecurityFilterChain` beans, matchers, headers, exception handling or session policy.

## How the chain is assembled

- Spring Security is a servlet filter chain (`springSecurityFilterChain`). Each `SecurityFilterChain` bean is matched in `@Order`; the first chain whose `securityMatcher` matches handles the request.
- Put the most specific chain first: actuator/management, then admin, then the application default. A catch-all chain placed first shadows every later one.
- `HttpSecurity` builds a chain for one matcher; return `http.build()`.
- Boot's auto-configuration backs off for the default chain when you define a `SecurityFilterChain` bean, but other auto-config (e.g., a `UserDetailsService` with a generated password) may still apply. Read the startup log.

## The lambda DSL (Spring Security 6 and 7)

```java
@Bean
@Order(1)
SecurityFilterChain actuator(HttpSecurity http) throws Exception {
    http.securityMatcher("/actuator/**")
        .authorizeHttpRequests(auth -> auth
            .requestMatchers("/actuator/health", "/actuator/health/**").permitAll()
            .anyRequest().hasRole("ACTUATOR"))
        .httpBasic(Customizer.withDefaults())
        .csrf(csrf -> csrf.disable());
    return http.build();
}

@Bean
@Order(2)
SecurityFilterChain api(HttpSecurity http) throws Exception {
    http.authorizeHttpRequests(auth -> auth
            .requestMatchers("/admin/**").hasRole("ADMIN")
            .requestMatchers("/api/public/**").permitAll()
            .anyRequest().authenticated())
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
        .csrf(csrf -> csrf.disable());   // stateless bearer-token API, no cookies
    return http.build();
}
```

- Order matters: `requestMatchers` rules are evaluated top to bottom, first match wins. A `permitAll()` for `/**` before an admin rule opens everything.
- `requestMatchers` is the modern API. `antMatchers`, `mvcMatchers`, `authorizeRequests` and `and()` were removed by Spring Security 7; do not copy 5.x tutorials.
- `Customizer.withDefaults()` is the idiomatic way to accept an option's defaults.

## Matchers

- `requestMatchers(String...)` matches MVC patterns in an MVC app and ant-style patterns otherwise; `requestMatchers(HttpMethod, ...)` narrows by method.
- `requestMatchers(EndpointRequest.to(...))` targets actuator endpoints (from `org.springframework.boot.actuate.autoconfigure.security.servlet`).
- Test the matcher, not the intention: an admin path reachable anonymously means the rule order or the pattern is wrong.

## Headers

- Defaults include cache control, `X-Content-Type-Options`, `X-Frame-Options`/frame options, `X-XSS-Protection` (legacy), and HSTS when secure. Do not disable the whole header writer to fix one header.
- `headers(h -> h.frameOptions(f -> f.sameOrigin()))` for H2 console or embedded frames; `contentSecurityPolicy` for a real CSP.
- HSTS only over HTTPS; it is hard to undo for its max-age.

## Session policy

| Policy | Effect | Use |
|---|---|---|
| `IF_REQUIRED` (default) | Creates a session when needed | Server-rendered forms |
| `STATELESS` | Never creates or uses a session | Bearer-token APIs |
| `NEVER` | Uses one if supplied, never creates | Rare |
| `ALWAYS` | Always uses one | Rare |

- `STATELESS` disables request cache and form-style flows; combine with a bearer mechanism.
- Session fixation protection is on by default for session-based auth; do not disable it.
- For replicas, sessions must live in a shared store (Spring Session JDBC/Redis) or the app must be stateless.

## Exception handling and entry points

- `exceptionHandling(e -> e.authenticationEntryPoint(...))` decides the 401 response; `accessDeniedHandler(...)` decides the 403.
- For APIs, an entry point that returns a JSON problem detail is better than an HTML login redirect.
- Do not configure a form login redirect on an API chain by accident.

## Context

- `SecurityContextHolder` holds the `Authentication` for the current thread; async and thread-pool boundaries lose it unless propagated (`DelegatingSecurityContextExecutor`, `SecurityContextHolder` strategy).
- Never trust a client-supplied header (`X-User-Id`, a "role" header) as identity unless a trusted gateway strips and sets it.

## Verification

- Anonymous, wrong-role and correct-role requests against every protected matcher, asserting 401/403/200.
- A test that the actuator chain, not the app chain, handles `/actuator/**`.
- A check that the header set is present on a response.
