# CI caching

Cache downloaded packages and build outputs deliberately. A cache that stores the resolved dependency tree can hide a stale lockfile or a missing declaration.

## Principles

1. **Key on the lock state**, not on the source tree: hash `uv.lock`, `poetry.lock`, `requirements.txt`, `Gemfile.lock`, `Cargo.lock`, `go.sum`, `composer.lock`, `pom.xml`, `gradle.lockfile` or `packages.lock.json`.
2. **Include the toolchain**: OS, language version and manager major. A cache from another major may be unusable.
3. **Split read/write**: restore keys scoped to the base branch; a pull request restores but does not save over the default cache.
4. **Do not cache resolved trees across unrelated locks**: `.venv`, `vendor`, `node_modules`, `target`, `bin`.
5. **Validate**: run a scheduled cold-cache job so the cache never becomes load-bearing.

## Cache locations

| Ecosystem | Cache path(s) | Typical key |
|---|---|---|
| pip | `~/.cache/pip` | OS + hash of requirements |
| uv | `uv cache dir` (`~/.cache/uv`) | OS + `uv.lock` hash |
| Poetry | `~/.cache/pypoetry` | OS + `poetry.lock` hash |
| Bundler | `vendor/bundle`, `~/.bundle/cache` | OS + `Gemfile.lock` hash + Ruby version |
| Cargo | `~/.cargo/registry`, `~/.cargo/git`, `target/` | OS + `Cargo.lock` hash + Rust version |
| Go | `GOMODCACHE` (`~/go/pkg/mod`), `GOCACHE` (`~/.cache/go-build`) | OS + `go.sum` hash + Go version |
| Composer | `COMPOSER_CACHE_DIR` (`~/.cache/composer`) | OS + `composer.lock` hash + PHP version |
| Maven | `~/.m2/repository` | OS + hash of `pom.xml` (or restore-only, save on default branch) |
| Gradle | `~/.gradle/caches`, `~/.gradle/wrapper` | OS + hash of build files/lockfile + Gradle version |
| NuGet | `~/.nuget/packages` | OS + hash of `packages.lock.json`/`Directory.Packages.props` |

Use the tool to print the path rather than assuming it:

```bash
pip cache dir
uv cache dir
bundle config get path
echo "${CARGO_HOME:-$HOME/.cargo}"
go env GOMODCACHE GOCACHE
composer config --global cache-dir
mvn help:evaluate -Dexpression=settings.localRepository -q -DforceStdout
echo "${GRADLE_USER_HOME:-$HOME/.gradle}"
dotnet nuget locals global-packages --list
```

## Example key strategy

```
key:   ${{ runner.os }}-${{ hashFiles('uv.lock') }}-${{ env.PYTHON_VERSION }}
restore-keys: |
  ${{ runner.os }}-${{ hashFiles('uv.lock') }}
  ${{ runner.os }}-
```

The broadest restore key is a fallback, not a guarantee. Always let the install run and repair the cache.

## What not to cache

- A virtualenv built for a different Python version or OS.
- `target/` shared across profiles (debug and release differ) or toolchains.
- Maven/Gradle caches written by a different JDK major without verification.
- `~/.m2/settings.xml` or any credential file.
- A `node_modules`/`vendor` tree from another lockfile.

## Offline installs

```bash
pip install --no-index --find-links wheelhouse -r requirements.txt
uv sync --offline
bundle install --local
cargo build --offline --locked
go build -mod=readonly ./...        # with GOPROXY=off and a populated module cache
composer install --no-interaction   # with COMPOSER_DISABLE_NETWORK or a mirror
mvn -o verify
./gradlew build --offline
dotnet restore --source /local/feed
```

Populate the offline cache on a trusted machine, verify hashes, and test the offline install in CI.
