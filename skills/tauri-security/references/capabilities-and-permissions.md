# Capabilities, permissions and scopes

## The model

- A **permission** is a named privilege: it enables commands, defines a scope, or both. Identifiers look like `<plugin>:default`, `<plugin>:allow-<command>`, or `core:<area>:<action>`.
- A **permission set** groups permissions under a new identifier.
- A **capability** grants permissions to specific windows or webviews, optionally per platform and optionally to remote URLs.
- Capabilities are **additive**: a window matched by several capabilities gets the union of their permissions.

```json
// src-tauri/capabilities/main.json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "main-capability",
  "description": "Main window only",
  "windows": ["main"],
  "permissions": [
    "core:path:default",
    "core:event:default",
    "core:window:default",
    "fs:allow-read-text-file",
    {
      "identifier": "fs:scope",
      "allow": ["$APPCONFIG/settings.json"]
    }
  ]
}
```

## Rules that prevent common mistakes

1. **Window labels, not titles.** `"windows": ["main"]` refers to the label. A new window with a new label gets nothing unless a capability names it.
2. **Explicit list wins.** All files in `capabilities/` are enabled by default. Once `tauri.conf.json` lists capabilities under `app.security.capabilities`, only those are used. Inline capabilities can be mixed with references.
3. **Splitting files is not splitting privilege.** If every file names `["*"]`, every window still gets everything.
4. **Prefer `allow-*` over `default`.** A plugin's `default` set often grants every command in the workflow. Grant the one command you need.
5. **Scope with allow and deny.** `deny` takes precedence. Use base-directory variables (`$APPCONFIG`, `$APPDATA`, `$RESOURCE`) instead of absolute user paths.
6. **Remote access is a separate boundary.** `remote.urls` lets a web origin use the API. On Linux and Android an iframe is indistinguishable from the window. Avoid it unless the design requires it, and then grant the minimum.

## App-defined permissions

You can define permissions for your own commands in `src-tauri/permissions/*.toml` and reference them in a capability:

```toml
[[permission]]
identifier = "allow-save-settings"
description = "Allows writing the app settings file."
commands.allow = ["save_settings"]

[[permission.scope.allow]]
path = "$APPCONFIG/settings.json"
```

Application-defined permissions do not need a plugin prefix; plugin prefixes are added automatically at compile time.

## Restricting command exposure

By default every command registered with `invoke_handler` is callable by every window. To restrict the set, configure `build.rs`:

```rust
fn main() {
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(&["save_settings"])),
    )
    .unwrap();
}
```

Then grant the corresponding permission per window. This is a separate layer from plugin permissions.

## Migrating from the Tauri 1 allowlist

- The v1 `tauri.allowlist` was removed. `tauri migrate` parses it and generates capability files.
- Review the generated file: the migration tends to translate the old allowlist literally, which may be broader than the app needs.
- File-system, shell, dialog, updater and other APIs are now plugins with their own permissions and JS packages.
- The asset scope moved from `tauri.allowlist.protocol.assetScope` to `app.security.assetProtocol.scope`.

## Review checklist

- [ ] Each capability names specific window labels.
- [ ] Each permission maps to a feature that exists.
- [ ] No `default` where a single `allow-*` would do.
- [ ] Every scope uses app/resource directories or an explicit user-chosen path.
- [ ] `deny` covers secrets and unrelated data.
- [ ] No `remote.urls` without a documented reason.
- [ ] Command exposure is restricted in `build.rs` if the app relies on it.
- [ ] The denied direction was tested, not just the allowed one.
