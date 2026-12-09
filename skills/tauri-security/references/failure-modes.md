# Security failure modes

## Capabilities and permissions

| Symptom | Cause | Recovery |
|---|---|---|
| Command still denied after adding a permission | Capability not in the explicit list, or wrong window label | Check `app.security.capabilities`, the label, and the permission identifier spelling. |
| Every window can do everything | `"windows": ["*"]` plus broad/default permissions | Split capabilities by label and grant `allow-*` narrowly. |
| New window has no access | Capability targets only `main` | Add the label to a capability or create a dedicated one. |
| Permission exists but scope rejects | Scope path does not match the resolved path | Use base-directory variables or the real absolute path; check `deny` precedence. |
| v1 allowlist seems ignored | Tauri 2 tree still using `allowlist` | The allowlist is gone in v2; migrate to capabilities and review the generated grants. |
| Remote page can call the API | `remote.urls` in a capability | Remove it, or restrict origin and permissions. On Linux/Android iframes are indistinguishable. |

## Validation and CSP

| Symptom | Cause | Recovery |
|---|---|---|
| Arbitrary file read | Command joins a user path without canonicalizing or confining | Canonicalize, check the root prefix, and prefer a relative name under a fixed root. |
| Shell injection | Frontend string passed to a shell | Use a fixed program and argument vector; never interpolate input into a shell string. |
| CSP has no effect | `app.security.csp` is unset | Set an explicit policy; CSP is only enabled when configured. |
| Assets blocked after CSP change | `img-src`/`connect-src` missing the asset or IPC origin | Add only the needed source; test the bundled app. |
| WASM frontend fails | `script-src` lacks `'wasm-unsafe-eval'` | Add it, and nothing broader. |
| CSP "fixed" by disabling modification | `dangerousDisableAssetCspModification` | Revert; fix the offending asset or directive. |
| Remote script still loads | `script-src` includes a CDN or `'unsafe-inline'` | Self-host the script; remove the remote source. |

## Asset protocol and updater

| Symptom | Cause | Recovery |
|---|---|---|
| `asset protocol not configured to allow the path` | Not enabled, or path outside scope | Enable it and add a matching allow pattern; remember `deny` wins. |
| Asset works for normal folders, not `.cache` | Unix dotfile matching | Use a literal `.segment` or deliberately set `requireLiteralLeadingDot: false`. |
| User-picked folder stops working after restart | Static scope only | Use persisted-scope with the `protocol-asset` feature. |
| Asset scope exposes `.ssh` or tokens | Broad `$HOME/**/*` | Narrow to app directories and add deny rules. |
| Updater rejects an update | Public key mismatch, missing `.sig`, or corrupt manifest | Re-sign with the matching key and regenerate the manifest. |
| Updater accepts HTTP endpoint | `dangerousInsecureTransportProtocol` | Remove it; use HTTPS. |
| Update key lost | No backup | No future updates are possible for installed apps; this is a design failure, record it. |
| Update key leaked | Key in repo or logs | Rotate the public key in a release, treat the old key as compromised, audit published manifests. |

## Dependency and platform

| Symptom | Cause | Recovery |
|---|---|---|
| Advisory in a Rust crate | `cargo audit` | Update or replace; record the advisory and the resolution. |
| Advisory in an npm package | `npm audit` | Update or replace; check whether it is in the shipped bundle. |
| WebView vulnerability | OS/browser advisory | The WebView is patched by the platform, not Tauri; require an updated OS/browser runtime and avoid loading untrusted content. |
| Dev server exposed | Bound to `0.0.0.0` on an untrusted network | Bind locally or use a trusted network; the dev server is unauthenticated. |

## Reporting

Report the permission delta, the validation added, the exploit attempted and its result, and what could not be tested. Never claim a vulnerability is fixed without a denied-path test or a documented reason it cannot be reproduced.
