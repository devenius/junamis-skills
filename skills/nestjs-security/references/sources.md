# Sources and version notes for NestJS security

## When to load this reference

Load before asserting that a guard, filter, CORS option, CSRF mechanism, security-header option, throttler setting or proxy behaviour exists in the installed project, and when recording the evidence behind a security review.

## 1. Version and configuration discovery

```bash
node -p "require('@nestjs/core/package.json').version"
node -p "require('@nestjs/common/package.json').version"
node -p "require('@nestjs/platform-express/package.json').version" 2>/dev/null || \
node -p "require('@nestjs/platform-fastify/package.json').version" 2>/dev/null || \
node -p "require('@nestjs/platform-node/package.json').version"
node -p "require('@nestjs/throttler/package.json').version" 2>/dev/null || echo "throttler not installed"
node -p "require('@nestjs/authorization/package.json').version" 2>/dev/null || echo "authorization not installed"
node -p "require('@nestjs/passport/package.json').version" 2>/dev/null || echo "passport not installed"
node -p "require('passport-jwt/package.json').version" 2>/dev/null || echo "passport-jwt not installed"
```

Also read: `main.ts` (`enableCors`, `enableCsrfProtection`, `useSecurityHeaders`, `trust proxy`, versioning), root module providers (`APP_GUARD`, `APP_INTERCEPTOR`, `APP_FILTER`), the auth module and strategies, and the configuration schema. Record the proxy topology; `trust proxy` cannot be judged from code alone.

## 2. Version gates

| Claim | Applies to | Evidence | Fallback |
|---|---|---|---|
| `enableCsrfProtection()` with Fetch Metadata/Origin checks | Nest 12.1+ | Method exists on the app; installed minor | `csrf-csrf` (Express) or `@fastify/csrf-protection` |
| `useSecurityHeaders()` with Helmet 8 defaults | Nest 12.1+ | Method exists; installed minor | `helmet` or `@fastify/helmet` |
| `errorCode` in `HttpException` options | Nest 12+ | Type of the options argument | Put `code` in the response object and normalize in the filter |
| `@nestjs/authorization` `@Policy()`/`@Can()`, deny-by-default global guard | Documented for current Nest; package must be installed | Package version and global guard order | Reflector metadata + a global guard |
| `@nestjs/throttler` v5 named sets, `ttl` in ms, object decorators | Throttler 5+ | Installed package major | v4 positional decorators and seconds |
| Fastify numeric `trustProxy` trusts no proxy | Fastify 5.12.1+ installed by platform-fastify 12 | Fastify version and runtime `request.ip` | Pass an address/range |
| Multipart part/nesting defaults | Nest 12.2–12.5 | Installed core minor | Set Multer/adapter limits explicitly |
| `http-errors` `expose: false` respected | Nest 12.2+ | Installed core minor | Do not rely on message suppression |

Do not present the current documentation's CSRF, header, authorization or throttler API as available on an older major. Nest 11 and earlier have a different surface; use the v11 archive or the matching release notes.

## 3. Claim-to-source map

| Claim | Official source | Caveat |
|---|---|---|
| Guards run after middleware and before interceptors/pipes | NestJS, *Request lifecycle* | Middleware has no handler metadata. |
| Global guards run before controller and route guards | NestJS, *Request lifecycle* | `APP_GUARD` registration order also matters. |
| A guard returning `false` produces `403` | NestJS, *Guards* | Throw `UnauthorizedException` for missing credentials. |
| `useGlobalGuards()` cannot inject module providers | NestJS, *Guards* | Use `APP_GUARD`. |
| `APP_GUARD` may be registered multiple times and all run | NestJS, *Guards* | Registration order is the execution order. |
| Catch-all filters should be declared before type-specific global filters | NestJS, *Exception filters* | A handled exception does not reach a broader filter. |
| Middleware errors reach only global filters | NestJS, *Exception filters* | No route has been selected yet. |
| CORS without `origin` returns `*` | NestJS, *CORS* | Not an allowlist; credentials change the risk. |
| `origin: true` with credentials is unsafe | NestJS, *CORS* | Echoes any origin. |
| Express and Fastify CORS method defaults differ | NestJS, *CORS* | List methods explicitly. |
| Built-in CSRF allows `GET`/`HEAD`/`OPTIONS` and rejects cross-site writes | NestJS, *CSRF protection* | Safe handlers must not mutate. |
| CORS origins are not automatically CSRF-trusted origins | NestJS, *CSRF protection* | List cross-origin frontends separately. |
| Built-in CSRF does not check WebSocket upgrades | NestJS, *CSRF protection* | Validate the handshake Origin in the gateway. |
| `useSecurityHeaders()` sends Helmet 8 defaults | NestJS, *Security headers* | CSP functions/nonces are not supported by the built-in options. |
| Swagger UI works with the default CSP | NestJS, *Security headers* | Custom scripts and plain HTTP may need changes. |
| Throttler storage is in-memory by default | NestJS, *Rate limiting* | Use shared storage across replicas. |
| Throttler `ttl` is milliseconds in v5 | NestJS, *Rate limiting* and changelog | v4 used seconds. |
| IPv6 trackers group by subnet prefix | NestJS, *Rate limiting* | Verify the installed major and custom tracker. |

## 4. Security review evidence

```text
Nest core / adapter / Node / throttler:
Auth packages and principal type:
Global guards (order) / interceptors / filters:
Protected routes enumerated: count; unprotected by design: count
Authorization model and resource lookup:
Tenant derivation and list filter:
Denial tests: 401 / 403 / 404 / wrong tenant / expired
Order test: result
Error envelope and redaction scan: result
CORS origins / credentials / methods:
trust proxy value and proxy topology:
Body/upload limits (proxy and app):
Cookie attributes / CSRF mechanism / throttler storage:
Checks run: command, environment, date
Not verified:
```

A configuration screenshot is not evidence that a control works. Record the request, the response and the log entry for each denial path.

## 5. Maintenance triggers

- Re-check the version gates when `@nestjs/core`, the adapter, `@nestjs/throttler`, `@nestjs/authorization` or the auth package major changes.
- Re-run the denial matrix after any change to global guard registration, module import order, route inventory or the error filter.
- Re-run CORS, CSRF and proxy tests after a CDN, load-balancer or domain change.
- Revisit throttle keys and storage after scaling past one replica.
- Remove advice that no longer applies to the oldest supported major instead of presenting contradictory defaults.

## Sources

- NestJS documentation: *Guards*, *Interceptors*, *Exception filters*, *Request lifecycle*, *Authentication*, *Authorization*, *CORS*, *CSRF protection*, *Security headers*, *Rate limiting* — https://docs.nestjs.com/ — accessed 2026-12-07.
- NestJS v11 documentation archive — https://docs.nestjs.com/v11 — accessed 2026-12-07.
- NestJS repository and release notes — https://github.com/nestjs/nest/releases — accessed 2026-12-07.
- `@nestjs/throttler` repository and changelog — https://github.com/nestjs/throttler — accessed 2026-12-07.
- OWASP, *ASVS 5.0.0*, published 2025-05-30; *API Security Top 10*, 2023 edition; *Authorization*, *Session Management*, *CSRF Prevention*, *HTTP Security Response Headers* cheat sheets — accessed 2026-12-07.
- RFC 6750, *Bearer Token Usage*, October 2012; RFC 7519, *JWT*, May 2015; RFC 9700, *OAuth 2.0 Security BCP*, January 2025 — accessed 2026-12-07.
