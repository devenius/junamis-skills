#!/usr/bin/env bash
# Exercise the server-side push policy against a disposable bare repository.
# Runs offline and cleans up after itself.
set -euo pipefail
cd "$(dirname "$0")/../.."

tmp="$(mktemp -d "${TMPDIR:-/tmp}/governance-test.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT

export GIT_AUTHOR_NAME="Fixture Bot"
export GIT_AUTHOR_EMAIL="fixture@example.test"
export GIT_COMMITTER_NAME="Fixture Bot"
export GIT_COMMITTER_EMAIL="fixture@example.test"

git init -q --bare "$tmp/remote.git"
git init -q -b main "$tmp/work"
cd "$tmp/work"
echo one > file.txt
git add file.txt
git commit -q -m "initial"
git remote add origin "$tmp/remote.git"
git push -q origin main

install -m 0755 "$OLDPWD/hooks/pre-receive" "$tmp/remote.git/hooks/pre-receive"

# A direct update of main must be rejected.
echo two >> file.txt
git commit -qam "direct update"
if git push -q origin main 2>"$tmp/main.err"; then
  echo "FAIL: direct push to main was accepted" >&2
  exit 1
fi
if ! grep -q "direct updates to main are rejected" "$tmp/main.err"; then
  echo "FAIL: main rejection message is missing or wrong" >&2
  cat "$tmp/main.err" >&2
  exit 1
fi

# A feature branch must be accepted.
git switch -q -c feature/example
if ! git push -q origin feature/example 2>"$tmp/feature.err"; then
  echo "FAIL: feature branch push was rejected" >&2
  cat "$tmp/feature.err" >&2
  exit 1
fi

# A lightweight tag must be rejected.
git tag v0.2.0
if git push -q origin v0.2.0 2>"$tmp/light.err"; then
  echo "FAIL: lightweight tag was accepted" >&2
  exit 1
fi
if ! grep -q "must be annotated" "$tmp/light.err"; then
  echo "FAIL: lightweight-tag rejection message is missing or wrong" >&2
  cat "$tmp/light.err" >&2
  exit 1
fi

# A new annotated tag must be accepted.
git tag -a v0.1.0 -m "release 0.1.0"
git push -q origin v0.1.0

# Moving an existing release tag must be rejected.
git tag -d v0.1.0 >/dev/null
git tag -a v0.1.0 -m "moved" HEAD~1
if git push -q --force origin v0.1.0 2>"$tmp/move.err"; then
  echo "FAIL: moved tag was accepted" >&2
  exit 1
fi
if ! grep -q "release tags are immutable" "$tmp/move.err"; then
  echo "FAIL: moved-tag rejection message is missing or wrong" >&2
  cat "$tmp/move.err" >&2
  exit 1
fi

echo "hook tests: ok"
