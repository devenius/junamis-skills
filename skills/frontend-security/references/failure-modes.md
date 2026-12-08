# Frontend security failure modes

## When to load this reference

Load when a client-side control failed, a policy broke legitimate behavior, an unsafe dependency or storage decision is discovered, or an exposure needs containment.

## Diagnosis table

| Failure | Symptom | Immediate action | Durable recovery |
|---|---|---|---|
| Stored XSS | Script runs from a profile, comment or ticket body | Contain the affected surface, remove the payload, check sessions | Sanitize or render as text, add regression test, review similar sinks |
| DOM XSS from a URL | Payload in a fragment, query or `location` value executes | Remove the route or parameter, preserve evidence | Parse and allowlist, stop writing to HTML, add CSP |
| mXSS through a sanitizer | Sanitized HTML re-parses into executable markup | Disable the rich-text path | Upgrade sanitizer, restrict tags, re-test parser edge cases |
| `javascript:` URL | Clicking a user link executes script | Disable the link field or render as text | Scheme allowlist after URL parsing |
| CSP report-only forever | Policy reports but does not block | Set an enforcement date and owner | Fix inline sources, enforce per route |
| CSP nonce cached | Nonce mismatch or reuse across responses | Purge cached HTML, regenerate per response | Never cache nonce-bearing HTML publicly |
| `unsafe-inline` added | Injected inline script executes despite CSP | Remove the exception or isolate the script | Nonce or hash path, third-party review |
| Trusted Types breakage | Widget stops rendering after enforcement | Roll back to report-only | Fix sinks or isolate the widget, then re-enforce |
| CSRF on a state change | Cross-site request mutates data | Disable the route or require re-auth | Token or Origin/Fetch Metadata check, `SameSite` defence in depth |
| CORS reflects origins | Any site reads authenticated responses | Restrict the origin list | Exact allowlist, `Vary: Origin`, server authorization |
| Token in `localStorage` | Any XSS yields durable access | Revoke sessions and rotate the token | Move to server session or safer storage, shorten lifetime |
| Third-party compromise | Unexpected requests or DOM changes | Remove or block the script, rotate exposed data | Self-host or pin with integrity, CSP restriction, vendor review |
| Frame escape | Embed navigates top page or reads state | Remove the embed | Sandbox, minimal `allow`, origin-checked messaging |
| Secret in bundle | Key visible in shipped JavaScript or map | Rotate the key immediately | Server-side call, secret scanning, artifact purge |
| Header stripped at edge | Source policy absent in deployed response | Treat the site as unprotected | Fix the CDN or proxy, verify effective response |
| Unsafe evidence | Real token or personal data in a report | Restrict access and rotate | Redact, set retention, use synthetic data |

## Exposure containment

When a secret, token or privileged credential may have reached the browser:

1. Assume it is public. Do not wait for proof of abuse.
2. Revoke or rotate it at the issuing system.
3. Remove it from source, build config, client environment variables, bundles and source maps.
4. Purge CDN and browser caches that may hold the artifact.
5. Check access logs for use from unexpected origins or locations.
6. Add a scan or review step that would catch the same pattern.
7. Record the incident without copying the secret into the ticket.

This is containment, not a full incident response. Escalate to `reliability-incident-response` when accounts or customer data are affected.

## Policy breakage

Stricter browser policy commonly breaks:

| Surface | Failure | Fix |
|---|---|---|
| Inline bootstrap script | CSP blocks it | Nonce or move to an external module |
| Third-party chat widget | Needs inline script or eval | Vendor-supported nonce path or isolated frame |
| Payment iframe | Blocked by `frame-src` or sandbox | Add exact origin and required `allow` token |
| SSO return flow | Cookie not sent under stricter `SameSite` | Adjust flow, use `SameSite=None; Secure` only if required |
| Legacy admin page | Inline handlers everywhere | Isolate the page, migrate handlers, enforce progressively |
| Browser extension | Injects script CSP blocks | Do not weaken the site for extensions; document the limitation |

Rollback is a valid step, but pair it with an owner, a reason and a date. A permanent rollback is a decision to accept the risk, not a fix.

## False confidence

| Claim | Why it is unsafe |
|---|---|
| "The scanner is green" | Scanners miss stored, DOM and business-logic flaws |
| "We use React, so it is safe" | Escape hatches, URLs and server-rendered HTML still need review |
| "CSP blocks XSS" | CSP reduces impact; it does not fix output handling |
| "SameSite handles CSRF" | Browser exceptions and flows still need a token or origin check |
| "The button is hidden" | Client visibility is not authorization |
| "The token is encrypted in storage" | A key shipped to the client is not a secret |
| "The vendor is reputable" | Supply-chain compromise is independent of reputation |
| "Headers are set in code" | The edge may strip or rewrite them |

## Reporting

State the affected surface, the trust boundary crossed, the observed evidence, the containment taken and what remains unverified. Do not include live payloads or secrets. Distinguish:

- **Confirmed:** observed in a safe environment with a request or DOM result.
- **Suspected:** code path and configuration indicate risk but no test was run.
- **Blocked:** the environment or access needed to verify is unavailable.

Never describe a suspected issue as exploited, and never claim a scan, penetration test or fix verification that did not run.

## Sources

- OWASP, *Cross Site Scripting Prevention Cheat Sheet* (living document, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
- OWASP, *Content Security Policy Cheat Sheet* (living document, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html
- OWASP, *Cross-Site Request Forgery Prevention Cheat Sheet* (living document, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
- W3C, *Trusted Types* Working Draft 7 October 2026: https://www.w3.org/TR/trusted-types/
- MDN, *Trusted Types API* (last modified 2026-12-03): https://developer.mozilla.org/en-US/docs/Web/API/Trusted_Types_API
