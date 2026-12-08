# Sources and evidence

All sources were opened on **2026-12-08** unless a table row says otherwise. Versions are the latest stable release reported by the source at that time; they are not assumptions about the reader's installation.

## Version record

| Tool | Version at check | Release date | URL |
|---|---|---|---|
| npm | 12.2.3 | 2026-11-11 | https://docs.npmjs.com/cli/v12/using-npm/changelog/ |
| pnpm | 12.26.0 | 2026-12-02 | https://github.com/pnpm/pnpm/releases |
| Yarn Berry | 4.19.0 | 2026-11-21 | https://github.com/yarnpkg/berry/releases |
| Yarn Classic | 1.22.22 | 2024-03-09 (frozen) | https://github.com/yarnpkg/yarn |
| Bun | 1.4.5 | 2026-11-19 | https://github.com/oven-sh/bun/releases |
| Corepack | 0.37.0 | 2026-12-05 | https://github.com/nodejs/corepack/releases |
| pip | 26.3 | 2026-11-02 | https://pypi.org/project/pip/ |
| uv | 0.13.13 | 2026-12-04 | https://github.com/astral-sh/uv/blob/main/CHANGELOG.md |
| Poetry | 2.5.2 | 2026-11-21 | https://pypi.org/project/poetry/ |
| Bundler / RubyGems | 4.1.1 | 2026-11-25 | https://rubygems.org/gems/bundler |
| Cargo (Rust) | Rust 1.100.1 / Cargo 0.101.0 | 2026-11-27 | https://doc.rust-lang.org/cargo/CHANGELOG.html |
| Go | 1.27.5 | 2026-12-04 | https://go.dev/doc/devel/release |
| Composer | 2.11.3 | 2026-11-24 | https://getcomposer.org/download |
| Apache Maven | 3.10.2 (4.0.0-rc-7 preview) | 2026-11-18 | https://maven.apache.org/docs/history.html |
| Gradle | 9.9.3 (8.14.8 maintenance) | 2026-11-27 | https://gradle.org/releases |
| NuGet (NuGet.CommandLine) | 8.0.0 | 2026-11-10 | https://www.nuget.org/profiles/nuget |

## Primary sources

| Source | Used for | URL |
|---|---|---|
| Semantic Versioning 2.0.0 | version precedence and compatibility vocabulary | https://semver.org/ |
| npm docs, *About semantic versioning* | node-semver range semantics | https://docs.npmjs.com/about-semantic-versioning |
| node-semver README | caret/tilde expansion, prerelease rules | https://github.com/npm/node-semver |
| pnpm docs | workspaces, overrides, frozen lockfile | https://pnpm.io/ |
| Yarn docs | `nodeLinker`, `resolutions`, `enableScripts` | https://yarnpkg.com/ |
| Bun docs | package manager and lockfile behavior | https://bun.com/docs |
| Python Packaging User Guide | pip resolution, requirements, hashes | https://packaging.python.org/ |
| uv docs | universal lockfile, workspaces, sync | https://docs.astral.sh/uv/ |
| Poetry docs | lockfile, groups, markers | https://python-poetry.org/docs/ |
| Bundler docs | Gemfile.lock, frozen/deployment | https://bundler.io/ |
| The Cargo Book | dependency specification, workspaces, `[patch]` | https://doc.rust-lang.org/cargo/ |
| Go Modules Reference | MVS, `go.sum`, proxies, `GOPRIVATE` | https://go.dev/ref/mod |
| Composer docs | lock vs update, platform config, audit | https://getcomposer.org/doc/ |
| Maven docs | dependency mechanism, `dependencyManagement` | https://maven.apache.org/guides/ |
| Gradle docs | dependency management, locking, verification | https://docs.gradle.org/current/userguide/ |
| NuGet docs | PackageReference, lock files, central package management | https://learn.microsoft.com/nuget/ |

## Version caveats

- Versions move quickly; this record is a snapshot. Confirm with the installed binary before relying on a flag or default.
- Yarn has two incompatible lines: Classic 1.x (frozen) and Berry 2.x–4.x. Do not apply one line's flags to the other.
- pnpm and npm change lockfile formats across majors. A lockfile is tied to the major that wrote it.
- Cargo version numbers track Rust releases; the `cargo` crate version (0.101.0) differs from the Rust version (1.100.1).
- Maven 4 is still a release candidate; this skill describes Maven 3.10 behavior unless the project uses Maven 4.
- NuGet ships inside the .NET SDK; the standalone `nuget.exe` version and the SDK-bundled version can differ.

## Verification record

When you verify a claim in a project, record:

```
date:
manager and version:
command:
lockfile (name, hash):
result:
not checked:
```

Keep the output with the change so a later reader can reproduce the claim.
