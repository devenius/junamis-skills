# Sources and version notes

Load this when a security claim depends on a version or when recording what an audit covered.

## Version anchors (checked 2026-12-08)

| Component | Anchor | Note |
|---|---|---|
| Express 5 | 5.3.0 (2026-10-09) | Node 18+. |
| Express 4 | 4.22.3 (2026-09-14) | Different async and `req.body` behavior. |
| body-parser (Express built-in parsers) | v2.4.0 | JSON limit 100kb, `strict` true; urlencoded `extended` false. |
| Node.js | 26.14.0 Active LTS | Authoring environment. |

Middleware such as helmet, cors, express-session, express-rate-limit and multer are versioned independently. Read the installed version's documentation; this table does not pin them.

## Sources consulted (opened 2026-12-08)

| Source | Used for |
|---|---|
| Express, *Security best practices* | Helmet headers, `x-powered-by`, cookies, session stores, brute force, dependency audit. |
| Express 5, *Error handling* | Default handler behavior, production stack behavior, `headersSent`. |
| Express 5, *Using middleware* | Four-argument error middleware. |
| Express 5, *Upgrade to Express v5* | `req.body`, `req.query`, async errors. |
| Express body-parser middleware (v2.4.0) | Parser defaults and 413 errors. |
| Express release v5.3.0 | Release date. |
| Node.js Release Working Group | LTS status. |

## Version-sensitive advice

| Advice | Check |
|---|---|
| Parser defaults | Express major and body-parser major |
| Error handler behavior | Express major |
| `trust proxy` syntax | Express major; `app.set` documentation |
| Session options | express-session major |
| CORS options | cors major |
| Rate-limit options | express-rate-limit major |
| Multipart limits | multer (or chosen parser) major |

## What does not count as evidence

- A configuration that "looks secure" without an abuse test.
- A CORS header from a tool that does not reflect the browser's preflight.
- A rate limiter tested from one process.
- A proxy-header test run without the real proxy chain.
- A dependency audit date older than the lockfile.

## Recording an audit

```text
Skill: express-security
Versions: <express, node, helmet, cors, session, rate limiter, multipart>
Auth: <mechanism>  Proxy: <topology and trust value>
Verified: <denial, origin, limit, spoof, leak tests run>
Unverified: <production proxy, third-party IdP, upload path>
Findings: <severity, location, fix>
```
