# Secrets boundary

## When to load this reference

Load this when configuration may contain a credential, token, password, private key or webhook secret, or when you must choose how a CLI receives sensitive input. This capability defines the boundary; the full lifecycle belongs to `security-secrets`.

## Boundary rule

Configuration may describe **where** a secret comes from. It must not contain the secret value.

| Location | Suitable for a secret? | Why |
|---|---|---|
| Committed config file | No | Disclosed to everyone with repository access and often to history |
| User config file | No by default | Readable by other processes and users; easy to copy |
| Command-line flag | No | Visible in process listings, shell history and CI logs |
| Environment variable | Delivery only | Visible to child processes, crash dumps and debug output |
| Protected file descriptor or stdin | Yes, short-lived | Not in argv or history; caller controls the pipe |
| OS keychain | Yes | Access controlled by the platform |
| Secret manager with workload identity | Preferred | Central rotation, audit and least privilege |

An environment variable is a delivery mechanism, not a storage boundary. Do not treat "it is only in an env var" as safe.

## Safe input patterns

1. **Reference, not value.** Store `token_ref = "prod/api"` or a key name in config; resolve it through the secret store at use time.
2. **File descriptor or stdin.** Accept `--token-file <path>` or read the value from stdin, with a documented permission check.
3. **OS keychain.** Use the platform store for developer credentials; document how to populate and clear it.
4. **Secret manager.** Fetch at runtime with a workload identity and a short TTL; never bake the value into an image or package.
5. **Interactive prompt.** Only when stdin is a TTY; disable echo; never write the value to a log or history.

Never offer a plain `--password` or `--token` flag as the primary path. If one exists for compatibility, mark it deprecated and warn that it is visible.

## File permissions and paths

- Create user config and secret files with restrictive permissions where the platform supports it.
- Do not follow an untrusted config path outside the allowed root; resolve and check it.
- Do not include secret files in the package, container image, source map or support bundle.
- Treat a config file copied into a container or CI artifact as potentially disclosed.

## Redaction

- Redact secret values in errors, resolved-config views, logs, traces, metrics and support bundles.
- Show the key, source and a fingerprint or last-four hint only if the product needs it.
- Redact before the value leaves the process; hiding it in a viewer is not redaction.
- Test with a synthetic canary that is safe to detect, and assert it is absent downstream.
- Never print a secret to prove that validation works.

## Leak response

If a secret was committed or logged:

1. Stop using it.
2. Revoke or rotate it first; cleanup comes later.
3. Check access logs for misuse.
4. Remove it from the current tree, then plan history and artifact cleanup.
5. Record the exposure window and notify the owner.

Do not repeat the value in the incident ticket or chat. Defer the full procedure to `security-secrets`.

## Checklist

- [ ] No secret value lives in a committed or user config file.
- [ ] No secret is accepted through argv as the normal path.
- [ ] A secret reference is resolved at use time, not copied into config.
- [ ] Errors and resolved views redact secret values.
- [ ] User config and secret files have restrictive permissions.
- [ ] A leak starts with revocation, not repository cleanup.
- [ ] The lifecycle owner is `security-secrets`.

## Sources

- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: secrets in flags, environment variables and safer input paths.
- Node.js v26.14.0, Process — https://nodejs.org/api/process.html — accessed 2026-12-08: `process.env` and environment visibility.
- XDG Base Directory Specification 0.8 — https://specifications.freedesktop.org/basedir-spec/latest/ — published 2021-05-08, accessed 2026-12-08: user configuration and state locations.
- npm CLI v11.21.3, package.json — https://docs.npmjs.com/cli/v11/configuring-npm/package-json — accessed 2026-12-08: published file set and always-ignored files.
- OWASP, Secrets Management Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-08: storage, rotation and detection boundaries.
