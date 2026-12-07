# Dependency, build-input and artifact inventory

## When to load this reference

Load when you must produce or review a dependency inventory, decide what is actually shipped, inspect lockfile and registry behavior, or bind an SBOM to a deployed artifact. The inventory is the basis for every later trust and vulnerability decision; an incomplete one silently narrows the review.

## What to inventory

| Layer | Include | Typical source | Shipped to runtime |
|---|---|---|---|
| Direct application dependencies | Runtime libraries, frameworks, drivers | Manifest and lockfile | Usually |
| Transitive dependencies | Everything the direct set pulls in | Lockfile or resolved graph | Usually |
| Development dependencies | Test, lint, build and codegen tools | Lockfile with scope metadata | No, but they run in CI |
| Build toolchain | Compiler, bundler, package manager, native toolchain | Runner image, version files | Build only |
| Base image and OS packages | Distro libraries, shells, CA certificates, package manager | Image config and OS package database | Yes |
| CI actions and reusable workflows | Third-party actions, plugins, workflow refs | Workflow files and workflow lockfile | Build only |
| Runtime extensions | Plugins, sidecars, agents, serverless layers | Deployment manifest and image | Yes |
| Infrastructure providers | Terraform/Helm providers, admission controllers | Lock file and provider version | Deploy time |
| Vendored or generated code | Copied libraries, generated clients | Vendor directory, generator config | Varies |

A manifest lists declared intent. A lockfile records resolution. The artifact records what actually runs. Use all three and state which one you could not obtain.

## Lockfiles by ecosystem

| Ecosystem | Common lockfile | Frozen or immutable install | Review focus |
|---|---|---|---|
| npm | `package-lock.json` | `npm ci` | Integrity hashes, registry URLs, lifecycle scripts |
| pnpm | `pnpm-lock.yaml` | `pnpm install --frozen-lockfile` | Overrides, peer resolution, patch entries |
| Yarn | `yarn.lock` | `yarn install --immutable` (modern Yarn) | Resolutions, registry scope, checksums |
| Python | `requirements.txt` with hashes, `poetry.lock`, `Pipfile.lock`, `uv.lock` | `pip install --require-hashes`, tool-specific sync | Hashes, index URL, transitive pins |
| Go | `go.sum`, `go.mod` | `go mod verify`, module downloads from the pinned graph | Replaced modules, pseudo-versions, private module paths |
| Maven/Gradle | dependency lock or verification metadata | Wrapper and lock/verification mode | Dynamic versions, repositories, checksums |
| Rust | `Cargo.lock` | `cargo build --locked` | Git dependencies, patches, build scripts |
| Ruby | `Gemfile.lock` | `bundle install --frozen` or deployment mode | Sources, platforms, native extensions |
| .NET | `packages.lock.json` | Restore with locked mode | Feed sources, transitive pins |
| Containers | Image digest | Pull by digest, not tag | Base image, layers, labels, OS packages |

Commands and flags change by major version. Read the installed tool's help or documentation before recording a command; a copied recipe that silently ignores the lockfile is worse than no command.

## Deriving the graph

1. **From the manifest:** list declared direct dependencies and their scopes.
2. **From the lockfile:** resolve the full transitive graph, including optional and platform-specific packages.
3. **From the artifact:** inspect the image or bundle for libraries, OS packages and files that the lockfile does not mention.
4. **From CI:** include actions, reusable workflows and build plugins, which are dependencies with execution rights.
5. **Reconcile:** explain every component present in the artifact but absent from the lockfile, and every lockfile component excluded from the artifact.

Record the resolution date, package manager version and artifact digest. Without those, the inventory cannot be reproduced.

## Shipped versus development-only

| Question | Why it changes the risk |
|---|---|
| Is the package in the runtime image or bundle? | A vulnerable development tool is not remotely reachable in production. |
| Does the build execute it? | A compromised build tool can insert code into a clean application. |
| Does it run with network or secret access? | A build-time package may reach the registry, cloud metadata or signing keys. |
| Is it optional or platform-specific? | A package absent on the deployed platform may still be reachable in another environment. |
| Is it vendored or patched? | The advisory may not match the patched code; check the patch and the version string. |

Never dismiss a development dependency as irrelevant without stating what it can do during the build.

## Registry and namespace trust

- **Scope private packages.** Configure the private scope to resolve only from the private registry; verify the public registry does not serve that name.
- **Check namespace ownership.** Confirm the publisher, repository and release history, not just the package name.
- **Pin integrity.** Use lockfile integrity hashes; do not install with integrity checking disabled.
- **Review registry configuration.** A committed or user-level `.npmrc`, `pip.conf`, `NuGet.config` or Maven settings file can redirect resolution to another host.
- **Separate credentials.** A read token for install must not be a publish token; a publish token must be scoped to the package or namespace.
- **Mirror carefully.** A private mirror or proxy is a trusted component; if it can serve arbitrary versions, it is part of the attack surface.

## Artifact inventory

For a container image, record:

- registry, repository and **digest** (not only a tag);
- base image and digest;
- OS distribution and package inventory;
- application layers and the files or binaries they add;
- build arguments and labels that identify source revision;
- signature and attestation references;
- SBOM reference and the digest it describes.

For a language bundle or binary, record the artifact hash, the build inputs, the runtime version and any embedded native libraries.

## Inventory checklist

- [ ] Package managers and versions are recorded.
- [ ] The committed lockfile is the resolution source, and CI uses frozen mode.
- [ ] Direct, transitive, development, build, and shipped components are distinguished.
- [ ] CI actions and build plugins are included with their refs.
- [ ] Base image and OS packages are included.
- [ ] The artifact digest is recorded and matches the reviewed artifact.
- [ ] Every artifact component is reconciled with the lockfile.
- [ ] Registry scopes and private namespace behavior are verified.
- [ ] Install scripts and native build steps are identified.
- [ ] SBOM or inventory retention and owner are stated.
- [ ] Gaps (artifact unavailable, registry unreachable, lockfile missing) are listed as unverified.

## Sources

- NIST SP 800-218, *SSDF Version 1.1*, February 2022 — <https://csrc.nist.gov/pubs/sp/800/218/final>. Accessed 2026-12-07.
- NIST SP 800-161 Rev. 1, *Cybersecurity Supply Chain Risk Management Practices*, May 2022 — <https://csrc.nist.gov/pubs/sp/800/161/r1/final>. Accessed 2026-12-07; confirm the current revision.
- CycloneDX specification 1.7, released 2025-10-21 — <https://cyclonedx.org/specification/overview/>. Accessed 2026-12-07.
- SPDX 3.0 — <https://spdx.dev/>. Accessed 2026-12-07.
- CISA, *Software Bill of Materials (SBOM)* — <https://www.cisa.gov/sbom>. Accessed 2026-12-07.
- OSV, *Open Source Vulnerabilities* — <https://osv.dev/>. Accessed 2026-12-07.
