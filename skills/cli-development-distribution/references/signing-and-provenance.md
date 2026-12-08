# Signing and provenance

## When to load this reference

Load when publishing checksums, choosing a signing identity, setting up notarization or Authenticode, or explaining how a user verifies a download. Load before changing a release workflow or rotating a key.

## Trust layers

| Layer | What it proves | What it does not prove |
|---|---|---|
| TLS to the download site | The connection reached the named host | The artifact is the one the maintainer built |
| SHA-256 checksum | The bytes match the published list | Who published the list |
| Signature over the checksum list | The list came from the signing identity | The build was reproducible or free of injected code |
| Provenance attestation | Which source and builder produced the artifact | That the source is safe |
| macOS notarization | Apple scanned the signed app and issued a ticket | That the app has no malicious behavior |
| Windows Authenticode | The binary was signed by the certificate holder | That the certificate holder is trustworthy |

Publish checksums and a signature over the checksum file, not a signature per artifact only. One signed list covers every target and is easier to verify.

## Sigstore workflow

Sigstore documents two modes for blobs:

```bash
# Keyless, recommended: identity from an OIDC provider
cosign sign-blob <file> --bundle bundle.sigstore.json

# Key-based: you own and protect the private key
cosign sign-blob --key cosign.key --bundle bundle.sigstore.json <file>
```

The bundle contains the signature, certificate, and transparency-log inclusion proof, so distribute the bundle with the artifact. In CI, `--yes` bypasses confirmation prompts; it is not an approval mechanism. Verification must use the installed cosign release's documented command and the expected identity or key, not merely "a signature exists".

Key custody:

- Keyless: control the OIDC identity and the workflow that can request it.
- Key-based: store the key in a KMS, hardware token, or CI secret with least privilege; never in the repository or artifact.
- Record the identity, issuer, and certificate validity used for each release.
- Publish a rotation and revocation procedure before it is needed.

## macOS

1. Build the artifact for the target architecture.
2. Sign with the project's Developer ID identity using the installed Xcode toolchain.
3. Submit for notarization and wait for acceptance.
4. Staple the ticket so the artifact verifies offline where the format supports it.
5. Verify on a clean machine, including the quarantine path.

Do not claim notarization because a signing command exited zero. Apple's requirements and `notarytool` behavior change with Xcode and macOS releases; confirm against the installed toolchain. The Apple documentation page did not render during authoring on 2026-12-08, so treat exact commands as discovery targets.

## Windows

1. Obtain an Authenticode certificate from an approved source.
2. Sign the binary and any installer.
3. Timestamp the signature so it remains valid after the certificate expires.
4. Verify with the Windows SDK's signature tool on a clean Windows machine.
5. Document SmartScreen behavior and the expected publisher name.

Node's single-executable documentation shows `signtool sign /fd SHA256` and notes that an unsigned binary still runs; "it runs" is not evidence of trust.

## SBOM and provenance

- Generate an SBOM in a standard format from the actual dependency graph used in the build.
- Attach provenance that names the source revision, build command, and builder identity.
- SLSA v1.2 is current; v1.1 is retired. State the specification version and level rather than claiming unverified compliance.
- Publish the SBOM and provenance next to the artifact; do not bury them in CI logs.
- Provenance is evidence about origin, not a guarantee of safety. Pair it with dependency review and signing.

## Verification instructions template

```text
1. Download <artifact> and <checksums> from <canonical URL>.
2. Verify the checksum: sha256sum -c checksums.txt
3. Verify the signature over checksums.txt using <identity/key> and <bundle>.
4. Compare the reported version: <artifact> --version
5. Report a mismatch; do not run the artifact.
```

Test the instructions on a machine that does not have the project's development environment. An instruction that requires a repository checkout is not a user verification path.

## Sources

- Sigstore, *Signing Blobs* — keyless and key-based `cosign sign-blob`, bundle contents, `--yes` in CI; accessed 2026-12-08: https://docs.sigstore.dev/cosign/signing/signing_with_blobs/
- Microsoft Learn, *SignTool* — `sign`, `timestamp`, `verify`; `/fd` and `/td` required by current SDK builds, SHA-256 recommended; updated 2026-11-20, accessed 2026-12-08: https://learn.microsoft.com/en-us/windows/win32/seccrypto/signtool
- SLSA, *Specification* — v1.2 current, v1.1 retired, provenance concepts; accessed 2026-12-08: https://slsa.dev/spec/v1.2/
- Node.js v26.14.0, *Single executable applications* — `codesign`, `signtool`, unsigned-binary caveat; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/single-executable-applications.html
- npm CLI v11.21.3, *Generating provenance statements* — registry provenance; accessed 2026-12-08: https://docs.npmjs.com/generating-provenance-statements
