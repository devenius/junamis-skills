# Authelia failure modes

Load when the portal redirects incorrectly, sessions are lost, a rule does not match, headers are spoofable or an upgrade fails.

## Symptom to first evidence

| Symptom | First evidence | Layer |
|---|---|---|
| Infinite redirect to portal | Browser cookie, `authelia_url`, `domain`, proxy scheme/host | Session or proxy |
| Login works, next request unauthenticated | `Set-Cookie` flags, cookie domain, `same_site` | Cookie |
| Random logouts across replicas | Session provider, Redis health, session secret | Session store |
| Rule does not apply | Rule order, criteria, `X-Forwarded-For` | Policy |
| `networks` rule matches attacker | Forwarding header source, trusted proxies | Trust |
| App sees wrong user | `Remote-*` header origin, app trusted proxy | Identity header |
| Authelia will not start | Config validation, storage connection, migration | Config/storage |
| 2FA lost for users | Encryption key, database restore | Storage |

## Redirect and cookie problems

1. Confirm Authelia is served over HTTPS and the protected app is HTTPS/WSS.
2. Confirm the proxy forwards the original host and scheme.
3. Confirm `session.cookies[].domain` is a parent of both the app and the portal, not a suffix of another configured domain, and not a public suffix or `localhost`.
4. Confirm `authelia_url` is the portal root for that domain.
5. Inspect the cookie in the browser: `Secure`, `HttpOnly`, `SameSite`, domain, expiry.

## Rule problems

- Read rules in order; find the first match, not the intended one.
- Check each criterion: a typo in `domain` or a regex that matches nothing silently falls through to `default_policy`.
- Remember `bypass` cannot have `subject`.
- Test with the CLI check command before deploying.

## Trust problems

- Send a forged `X-Forwarded-For` from an untrusted client and compare the decision.
- If it changes, fix the proxy: strip and overwrite, trust only known peers.
- Check `Remote-*` headers from a non-proxy container; they must not be honored.
- Do not trust a whole Docker network for identity headers.

## Storage and upgrade

- Back up the database **and** `encryption_key`, `jwt_secret`, session secret and config.
- Restore into a scratch instance and log in before touching production.
- If migrations fail, restore the pre-upgrade backup with the matching Authelia version.
- Changing the encryption key is a deliberate CLI operation with the service stopped.

## Lockout

Keep a break-glass path: a second admin, a local account if supported, console access to the proxy, and a copy of the config. Canary a policy change on one host. If locked out, fix via filesystem access to config/database, not by disabling the gateway and leaving apps exposed.

## Reporting

Name the missing evidence: a proxy you do not control, a second factor you could not test, a restore you were not allowed to perform. Do not report a policy as enforced because it appears in YAML.
