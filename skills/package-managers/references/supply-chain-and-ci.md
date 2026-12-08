# Supply chain and CI

## Trust boundaries

A dependency passes through several parties: the maintainer's source, the registry, the mirror/proxy, the local cache, the resolver, and the install scripts. Each is a place where the artifact can change. Reproducibility narrows the surface; it does not remove it.

```
manifest range -> registry metadata -> tarball -> integrity hash -> cache -> installed files -> build scripts
```

Record the hash at the point you trust it, and verify it at the point you consume it.

## Registry authentication

Keep credentials out of the repository. Read them from the environment or a per-user config file.

- **npm/pnpm/Yarn:** `.npmrc` with `//registry.example.com/:_authToken=${NPM_TOKEN}`; scoped registries via `@scope:registry`. Yarn Berry uses `.yarnrc.yml` `npmScopes`.
- **Python:** `pip.conf`/`uv.toml` index URLs with `${VAR}` expansion or a keyring; never inline a password.
- **Ruby:** `~/.gem/credentials` or `GEM_HOST_API_KEY`.
- **Rust:** `~/.cargo/credentials.toml` (or a credential provider).
- **Go:** `GOPRIVATE`, `GONOPROXY`, `GONOSUMDB` plus a netrc for the private host.
- **PHP:** `auth.json` outside the project, or `COMPOSER_AUTH`.
- **JVM:** `~/.m2/settings.xml` `<servers>`; Gradle credentials via properties or environment.
- **.NET:** `NuGet.config` with `packageSourceCredentials`, preferably from environment variables.

Rules: least privilege, short-lived tokens, one token per registry, no token in CI logs. If a token leaks, rotate it; do not merely delete the line.

## Integrity and provenance

- **Lockfile integrity:** most lockfiles store a content hash per package. A changed hash for an unchanged version is a red flag.
- **Hash-checked installs:** `pip install --require-hashes`, `bundle lock --add-checksums`, Cargo's crate checksums, Go's `go.sum` + checksum database, NuGet signed packages, Maven/Gradle checksum and signature verification.
- **Provenance:** npm `--provenance` (Sigstore attestations), PyPI Trusted Publishing attestations, RubyGems signed gems, NuGet repository signatures. Provenance proves who built an artifact and from what; it does not prove the code is benign.
- **Fail closed:** a verification error is a stop, not a warning to silence. Investigate the cache, the proxy and the registry before disabling verification.

## Install scripts and build hooks

Dependency code runs during install in most ecosystems.

| Ecosystem | Hook | Control |
|---|---|---|
| npm | `preinstall`/`install`/`postinstall` | `--ignore-scripts` (all or nothing) |
| pnpm | same | `onlyBuiltDependencies`, `pnpm approve-builds` |
| Yarn Berry | same | `enableScripts` (4.14+ blocks by default for new projects) |
| Bun | same | `trustedDependencies` |
| Python | `setup.py`, build backend | prefer wheels; `--no-build-isolation` only with a reason |
| Ruby | native extensions | review the gem; compile in a controlled image |
| Rust | `build.rs` | always runs; review the crate |
| Go | none at module download | `go generate` is explicit, not automatic |
| PHP | Composer `scripts` | `--no-scripts` |
| JVM | Maven/Gradle plugins | pin plugin versions; review build scripts |
| .NET | MSBuild targets | review packages that ship targets |

Default to the least execution that still builds the project, and state the reason whenever scripts stay enabled.

## Typosquatting and dependency confusion

- A private package name must resolve from the private registry. If the public registry can win, an attacker can publish the same name.
- Configure scope-to-registry mapping explicitly, and check it with the manager's config command.
- Prefer scoped names for internal packages.
- Cooldowns reduce exposure to freshly published malicious versions: pnpm `minimumReleaseAge`, Yarn `npmMinimalAgeGate`, Cargo `global-min-publish-age` (Rust 1.100). They are a mitigation, not a guarantee.

## CI caching

Cache downloads, never the resolved tree across unrelated lockfiles.

| Ecosystem | Cache paths | Key |
|---|---|---|
| npm | `~/.npm` | OS + lockfile hash |
| pnpm | `pnpm store path` | OS + lockfile hash |
| Yarn | `YARN_CACHE_FOLDER` / `.yarn/cache` | OS + lockfile hash |
| Bun | `~/.bun/install/cache` | OS + lockfile hash |
| pip | `~/.cache/pip` | OS + requirements hash |
| uv | `uv cache dir` | OS + `uv.lock` hash |
| Poetry | `~/.cache/pypoetry` | OS + `poetry.lock` hash |
| Bundler | `vendor/bundle`, `~/.bundle/cache` | OS + `Gemfile.lock` hash |
| Cargo | `~/.cargo/registry`, `~/.cargo/git`, `target/` | OS + `Cargo.lock` hash (split target by profile) |
| Go | `GOMODCACHE`, `GOCACHE` | OS + `go.sum` hash |
| Composer | `COMPOSER_CACHE_DIR` | OS + `composer.lock` hash |
| Maven | `~/.m2/repository` | OS + `pom.xml` hash (or always restore, save on default branch) |
| Gradle | `~/.gradle/caches`, `~/.gradle/wrapper` | OS + `gradle.lockfile`/build files hash |
| NuGet | `~/.nuget/packages` | OS + `packages.lock.json`/props hash |

Guidance:

- Include the manager major in the key; a cache written by another major can be unusable.
- Use restore keys scoped to the base branch, but never let a cache hide a missing lockfile entry.
- Do not cache `node_modules`, `.venv`, `vendor`, `target` or `bin` across unrelated lockfiles unless the project deliberately vendors them.
- Validate the cache by running one cold-cache job on a schedule.
