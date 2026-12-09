---
name: tauri-security
description: "Use for Tauri's security boundary: capabilities and permissions, the v1 allowlist versus v2 capability model, command scopes, IPC argument validation, CSP, asset-protocol scope, remote content access, and updater signature trust. Discovers the Tauri major and current capability configuration before changing anything."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: tauri
  category: mobile-desktop
  kind: capability
---

# Tauri security

## Purpose and activation

Constrain what the WebView can ask the Rust core to do, and what the Rust core will do with untrusted input. Tauri assumes the WebView may be compromised. Version 2 replaced the coarse v1 allowlist with an ACL: **permissions** describe command privileges and scopes, **capabilities** grant them to specific windows or webviews. Content Security Policy limits what the page can load or connect to, the asset protocol decides which files can be served, and the updater decides which updates will be trusted.

The outcome is a narrower, explicit security boundary: the minimum permission for a feature, a validated command, a CSP that does not need `'unsafe-inline'` or a remote wildcard, a filesystem/asset scope that names real directories, and a signed update path.

Activate when:

- adding or reviewing a capability file or permission identifier;
- migrating a Tauri 1 allowlist to Tauri 2 capabilities;
- a command takes a path, URL, shell argument or other untrusted input;
- configuring CSP, `connect-src`, remote content access, or the asset protocol;
- configuring or auditing the updater public key and signing.
- a review asks "can this window do more than it should?"

Deactivate for ordinary command design (`tauri-architecture`), packaging (`tauri-release`), or generic web security that is not Tauri-specific (`security-web-security`).

## When not to use

- **Command structure, state, events, windows, menus:** use `tauri-architecture`.
- **Bundle targets, code signing, notarization, CI:** use `tauri-release`; updater *artifact* production belongs there, updater *trust configuration* belongs here.
- **Rust language or async details:** use `rust*`.
- **General web application security (XSS, CSRF, headers) outside the Tauri boundary:** use `security-web-security` and `frontend-security`.
- **Secret storage and rotation:** use `security-secrets`.
- **Threat modelling before any code exists:** use `security-threat-modeling`.
- **Broad Tauri triage:** start with `tauri`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Tauri major | `src-tauri/Cargo.toml`, `Cargo.lock`, `package.json`, `tauri.conf.json` shape. v1: `tauri.allowlist`. v2: `app.security.capabilities` plus `src-tauri/capabilities/`. Current core line on 2026-12-08: 2.13.0. |
| Capability files | Every `src-tauri/capabilities/*.json|toml`: `identifier`, `windows`, `webviews`, `platforms`, `remote.urls`, `permissions`. |
| Effective capabilities | Whether `tauri.conf.json > app.security.capabilities` lists them (once explicit, only those are used), and which windows match which files. Remember capabilities merge for a window in more than one. |
| Permissions and scopes | Permission identifiers (`core:*`, `<plugin>:default`, `<plugin>:allow-*`), app-defined permissions in `src-tauri/permissions/`, and each scope's allow/deny paths. |
| Command surface | Every `#[tauri::command]`, its arguments, and whether `build.rs` restricts commands with `AppManifest::commands`. All registered commands are callable by all windows by default. |
| Validation | Path canonicalization and root confinement, URL parsing and allowlists, integer bounds, string length, shell-argument handling, file size limits. |
| CSP | `app.security.csp` (string or object), `connect-src`, `script-src`, `style-src`, `img-src`, `'wasm-unsafe-eval'` for WASM, and any `dangerousDisableAssetCspModification`. |
| Asset protocol | `app.security.assetProtocol.enable`, `scope` (array or `allow`/`deny`/`requireLiteralLeadingDot`), and every `convertFileSrc` call. |
| Remote content | Any `remote.urls` capability, external URLs loaded in the WebView, and whether the app can navigate away from bundled content. |
| Updater | `plugins.updater.pubkey`, `endpoints`, `dangerousInsecureTransportProtocol`, `createUpdaterArtifacts`, and where the private key lives. |
| Dependencies | `Cargo.lock`, frontend lockfile, `npm audit` / `cargo audit` output. |
| Checks | `cargo test`, `cargo clippy`, frontend tests, a security-focused E2E scenario, and `tauri build` for the real bundle. |
| Acceptance | The concrete exploit or misuse that must now be blocked, and the evidence that it is. |

If the Tauri major or the effective capability set cannot be established, stop and report it.

## Workflow

1. **State the security outcome.** "The settings window can read and write only `$APPCONFIG/settings.json`, and no other window can call the write command" is an outcome.
2. **Discover.** Complete the table. Record the effective permissions per window before editing.
3. **Map the attack surface.** Untrusted input: IPC arguments, file contents, remote URLs, update manifests, plugin responses. Trusted code: the Rust core, but only if it validates.
4. **Choose the narrowest control.** Use the table below. Prefer a specific permission and scope over a default set; prefer validation in Rust over a permission that trusts the caller.
5. **Apply the smallest change.** Do not widen a capability to make a test pass. Do not disable CSP to make an asset load.
6. **Validate in depth.** Capability (who may call) + command validation (what is safe) + CSP (what may load) + scope (which paths).
7. **Verify.** Build the real app, attempt the allowed action and the denied action, and check the generated schema and logs.
8. **Report.** State the permission delta, the validation added, the residual risk and what was not tested.

### Control selection

| Risk | Control | Notes |
|---|---|---|
| A window can call too many commands | Per-window capability with specific permissions | Capabilities are keyed by window label; merge is additive. |
| A command reads any file | App-defined permission with a narrow scope, plus Rust path validation | Scope alone is not enough if the command builds a path from input. |
| XSS can exfiltrate data | Restrictive CSP (`default-src 'self'`, explicit `connect-src`) | Tauri appends nonces/hashes to bundled code at compile time. |
| Arbitrary local file served | `assetProtocol.scope` with allow/deny and literal dot handling | `deny` wins; default on Unix does not match dotfiles. |
| Untrusted remote page gets API access | Avoid `remote.urls`; if required, scope it tightly | On Linux/Android iframes are indistinguishable from the window. |
| Malicious update | Updater signature verification with an offline private key | Signatures cannot be disabled. |
| v1 allowlist still in use | Migrate to capabilities | `tauri migrate` helps, but review the generated permissions. |

## Correctness, security and operations

- **Allowlist versus capabilities.** Tauri 1 enabled commands per app through `tauri.allowlist`; Tauri 2 grants permissions per window/webview through capabilities. A v2 tree with an allowlist is not enforcing what its author thinks.
- **Default exposure.** Commands registered through `invoke_handler` are callable by every window and webview unless restricted with `AppManifest::commands` in `build.rs`. Capabilities control plugin/core permissions and scopes; design command exposure deliberately.
- **Capabilities are additive.** A window matching several capabilities receives the union. Splitting files does not split privileges if every file lists the same window.
- **Scope is not validation.** A filesystem scope limits which paths a plugin may touch; a custom command that receives a path must canonicalize it and confine it itself.
- **Remote access is high risk.** By default only bundled code can use the API. `remote.urls` re-opens that boundary. On Linux and Android Tauri cannot distinguish an iframe from the window, so never combine remote access with broad local permissions.
- **CSP is off unless configured.** Set it, keep it restrictive, and prefer `'self'` plus explicit origins. WASM frontends need `'wasm-unsafe-eval'`. Avoid `'unsafe-inline'` and remote wildcards.
- **Asset protocol is a file-exposure surface.** Enable it only when needed, allow specific directories, add `deny` for secrets, and remember dotfile matching on Unix.
- **Updater trust is key custody.** The public key goes in config; the private key never does. If it leaks, an attacker can sign updates for your users.
- **Update dependencies.** The WebView itself is patched by the OS/browser; Tauri, Rust crates and npm packages are your responsibility. Use `cargo audit`/`npm audit` where available.
- **Development server exposure.** The dev server is typically unauthenticated and unencrypted; develop only on trusted networks.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Capability has no effect | Permission still denied at invoke | Check the identifier is listed in `app.security.capabilities` if explicit, and the window label matches. |
| Over-broad permission | Any window can call a sensitive command | Narrow the capability to one window and one command; test the denied case. |
| Path traversal | Command accepts `../../etc/passwd` | Canonicalize and confine to an allowed root; reject `..` after resolution. |
| Shell injection | Frontend string passed to a shell | Never build shell commands from input; use an argument vector and a fixed program. |
| Asset protocol leaks files | Broad `$HOME/**/*` or `**/*` | Narrow to app directories; add deny rules; review `requireLiteralLeadingDot`. |
| CSP bypassed by remote script | `script-src` includes a CDN or `'unsafe-inline'` | Remove the remote source; self-host or hash the script. |
| Remote capability opens the API | `remote.urls` plus broad permissions | Remove it or restrict to a trusted origin and minimal permissions. |
| Updater accepts a bad bundle | Signature check fails | Fix key matching; never disable verification. |
| Legacy allowlist assumed to apply | `allowlist` present in a v2 config | Migrate and verify the generated capabilities. |
| Dependency advisory | `npm audit` / `cargo audit` | Update or replace the dependency; record the advisory. |

When a certificate, platform, device or key is unavailable, stop and report the blocker with the exact command attempted.

## Verification and completion criteria

```bash
# capability and schema evidence
cargo check --manifest-path src-tauri/Cargo.toml
ls src-tauri/capabilities
cat src-tauri/gen/schemas/desktop-schema.json | head   # generated; do not commit

# dependency and code checks
cargo audit            # if installed
npm audit              # or the package manager's equivalent
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings

# behaviour
npm run tauri dev      # attempt the allowed and denied actions manually
npm run tauri build    # verify the bundled app, not only dev
```

Add a task-specific check: invoke a forbidden command and confirm rejection; pass a traversal path and confirm rejection; load an asset outside scope and confirm refusal; verify the updater rejects a tampered `.sig`.

Complete when:

- the Tauri major and effective capability set per window are recorded;
- each added permission is justified by a feature and tested in the denied direction;
- every command with untrusted input has validation in Rust;
- CSP and asset-protocol scope are explicit and reviewed;
- updater trust (public key, endpoint TLS, key custody) is addressed when in scope;
- the checks ran and their results are reported;
- residual risk and untested platforms are listed;
- no unrun check or unverified exploit claim is reported as passed.

## Related first-party skills

- `tauri` and `tauri-architecture` / `tauri-release` for the app, IPC design and distribution.
- `security`, `security-threat-modeling`, `security-secrets`, `security-supply-chain`, `security-web-security` for the generic discipline behind the Tauri adaptation.
- `frontend-security` for XSS and browser-side concerns in the WebView.
- `rust`, `rust-language` for writing validated, ownership-safe commands.
- `testing`, `testing-end-to-end` for the denied-path scenarios.
- `devops-ci-cd` for audit and signing steps in the pipeline.

## External recommendations

None. `catalog/external-skills.yaml` has no Tauri-specific entry as of 2026-12-08. Use the official Tauri security documentation and first-party guidance; do not install or bundle external skills.

## Sources

- Tauri, *Capabilities* (capability files, window-label boundaries, remote URLs, merge semantics, default command exposure): https://tauri.app/security/capabilities/. Accessed 2026-12-08.
- Tauri, *Permissions* (permission identifiers, scopes, sets): https://tauri.app/security/permissions/. Accessed 2026-12-08.
- Tauri, *Content Security Policy* (only active when configured; compile-time nonces/hashes; WASM): https://tauri.app/security/csp/. Accessed 2026-12-08.
- Tauri, *Asset protocol scope* (`enable`, `scope`, allow/deny, `requireLiteralLeadingDot`): https://tauri.app/security/asset-protocol/. Accessed 2026-12-08.
- Tauri, *Updater* (mandatory signature, `pubkey`, endpoints, TLS, downgrade comparator): https://tauri.app/plugin/updater/. Accessed 2026-12-08.
- Tauri, *Upgrade from Tauri 1.0* (allowlist to capabilities; updater plugin): https://tauri.app/start/migrate/from-tauri-1/. Accessed 2026-12-08.
- Tauri, *Application Lifecycle Threats* (development server, build, distribution and runtime threats): https://tauri.app/security/lifecycle/. Accessed 2026-12-08.
- Tauri, *Calling Rust from the Frontend* (commands and IPC types): https://tauri.app/develop/calling-rust/. Accessed 2026-12-08.
- Tauri, *Tauri Core Releases* (2.13.0, 2026-11-28): https://tauri.app/release/core/. Accessed 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Capabilities and permissions](references/capabilities-and-permissions.md) | Designing or reviewing capability files, permission sets and scopes, or migrating a v1 allowlist |
| [IPC validation and CSP](references/ipc-validation-and-csp.md) | Validating untrusted command input and locking down page content |
| [Asset protocol and updater](references/asset-protocol-and-updater.md) | Scoping file exposure and configuring update trust |
| [Failure modes](references/failure-modes.md) | Diagnosing a denied call, over-broad grant, leaked asset or rejected update |
| [Sources](references/sources.md) | Checking the exact Tauri page, version and date behind a claim |
