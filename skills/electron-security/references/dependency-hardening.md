# Dependency hardening

An Electron app ships three large upstream codebases (Chromium, Node.js and Electron itself) plus every npm package and native module it bundles. Treat all of them as attack surface.

## Version support

- The Electron team supports the **latest three stable majors**. An app outside that window receives no Electron security fixes, even if Chromium patched the issue.
- Upgrade one major at a time, reading the breaking changes document and testing the packaged app.
- Electron bundles Node and Chromium; the Node on the developer machine is irrelevant to the shipped runtime.

## Advisory sources (verify before citing)

- Electron security advisories and releases: https://releases.electronjs.org and the Electron GitHub security policy.
- Chromium release notes: https://chromereleases.googleblog.com
- Node.js security releases: https://nodejs.org/en/security
- npm advisory database via `npm audit` / `pnpm audit`.

Do not quote a CVE id, severity or fixed version from memory. Look it up and record the URL and date.

## Audit workflow

```bash
pnpm audit --prod            # or npm audit --omit=dev
pnpm outdated
pnpm why <package>           # why is it installed?
```

For each finding:

1. Confirm it affects the shipped runtime (not only a dev dependency).
2. Determine whether the vulnerable code path is reachable.
3. Update, replace, or remove; prefer an upstream fix over a patch.
4. Rebuild and re-run the packaged app and negative tests.
5. Record the advisory, the decision and the date.

## Native modules

- Rebuild against Electron; match `process.versions.modules`.
- Prefer modules with prebuilt Electron binaries or clear build instructions.
- Each native module is privileged (runs in main or an unsandboxed context) and increases the trust surface.
- Vet maintenance status and licensing.

## Supply-chain practices

- Commit the lockfile and use a frozen install in CI.
- Pin the Electron version deliberately; review upgrades.
- Minimize dependencies; each one is code you ship.
- Generate an SBOM and provenance metadata if the project's release process requires it.
- Protect the publishing and signing pipeline: whoever controls it controls all users (see `electron-release` and `security-secrets`).

## Secrets

- Never ship API keys, signing secrets or tokens in the app bundle; any bundled secret is extractable.
- Use the OS keychain via `safeStorage` for user secrets where appropriate (requires a stable, signed app on macOS).
- Scan the packaged asar for `.env` files, source maps and credentials before release.

## Verification

- The shipped Electron is supported and its Chromium/Node versions are recorded.
- `audit` findings are fixed or documented as accepted with a reason.
- No dev-only dependency leaks into the production artifact.
- The packaged app passes the same negative tests after every dependency change.
