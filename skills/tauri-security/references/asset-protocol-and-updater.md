# Asset protocol and updater trust

## Asset protocol

The asset protocol serves files from disk to the WebView, typically through `convertFileSrc`. It is a deliberate exposure of the local filesystem and must be scoped.

```json
{
  "app": {
    "security": {
      "assetProtocol": {
        "enable": true,
        "scope": {
          "allow": ["$APPCACHE/**/*", "$RESOURCE/**/*"],
          "deny": ["$APPCACHE/**/secrets/**"]
        }
      }
    }
  }
}
```

Rules:

- `enable` must be `true`; a `scope` alone does nothing.
- `scope` is either an array (allow only) or an object with `allow`, `deny` and `requireLiteralLeadingDot`.
- `deny` overrides `allow`.
- Resolved paths are usually absolute. A pattern like `*/**` may never match; use `$VAR/**/*`, `/home/user/**/*` or another form that mirrors the real path.
- On Unix, `requireLiteralLeadingDot` defaults to `true`, so `*`/`**` do not match segments starting with `.` (for example `.cache`, `.ssh`). Prefer a literal dot segment over disabling it.
- Prefer `**/*` over bare `**` when you mean files under a tree.
- Runtime-chosen paths (a folder picked in a dialog) may need the persisted-scope plugin with the `protocol-asset` feature to survive a restart.
- Keep the CSP `img-src` (or relevant directive) in sync with `asset:` and the asset origin.

Never scope `$HOME/**/*` or `**/*` without a strong, documented reason and a deny list for secrets.

## Updater trust

The updater verifies a signature over each update bundle. **The signature cannot be disabled.** Trust is established by:

1. A private key used at build time (`TAURI_SIGNING_PRIVATE_KEY`, optional password).
2. A public key in `tauri.conf.json > plugins.updater.pubkey` (content, not a path).
3. A manifest (static JSON or dynamic server) whose `signature` fields match the `.sig` files.
4. TLS on the endpoint in production. `dangerousInsecureTransportProtocol` exists but should not be used.
5. A capability granting the updater permission (`updater:default` or narrower).

```json
{
  "bundle": { "createUpdaterArtifacts": true },
  "plugins": {
    "updater": {
      "pubkey": "<public key content>",
      "endpoints": ["https://releases.example.com/{{target}}/{{arch}}/{{current_version}}"]
    }
  }
}
```

## Key custody

- Generate once: `npm run tauri signer generate -- -w ~/.tauri/myapp.key`.
- Store the private key offline or in a hardware-backed secret store; back it up.
- If it is lost, existing installs can never be updated.
- If it leaks, an attacker can sign updates. Rotate the public key in a release as soon as possible and treat the old key as compromised.
- Never put the private key in the repository, `tauri.conf.json`, a frontend asset or logs.

## Manifest validation

Tauri validates the whole manifest before comparing versions, so one incomplete platform entry blocks every platform. Required keys are `version`, `platforms.<target>.url` and `platforms.<target>.signature` (static JSON), or `version`, `url` and `signature` (dynamic response). A dynamic server returns `204 No Content` when no update is available.

## Downgrade and rollback

By default only a greater version is installed. A downgrade requires the updater builder's `version_comparator`; use it only for a deliberate rollback policy, and test it. Withdraw or repoint the manifest when a bad release must stop. Keep the previous signed artifacts and the previous manifest.

## Review checklist

- [ ] Asset protocol enabled only if needed.
- [ ] Scope uses app/resource directories; deny covers secrets.
- [ ] CSP matches the asset origin.
- [ ] Updater public key is present and matches the CI signing key.
- [ ] Endpoint is HTTPS and under your control.
- [ ] Private key is outside the repo and backed up.
- [ ] Update was tested from the previous released version.
- [ ] Downgrade policy is explicit.
