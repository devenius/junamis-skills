#!/usr/bin/env bash
# Exercise the push policy against a throwaway bare repository.
set -euo pipefail
cd "$(dirname "$0")/../.."

tmp="$(mktemp -d "${TMPDIR:-/tmp}/acme-hook.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT

export GIT_AUTHOR_NAME="Fixture Bot" GIT_AUTHOR_EMAIL="fixture@example.test"
export GIT_COMMITTER_NAME="Fixture Bot" GIT_COMMITTER_EMAIL="fixture@example.test"

git init -q --bare "$tmp/origin.git"
git init -q -b main "$tmp/work"
cd "$tmp/work"
echo one > file.txt
git add file.txt
git commit -q -m initial
git remote add origin "$tmp/origin.git"
git push -q origin main
install -m 0755 "$OLDPWD/hooks/pre-receive" "$tmp/origin.git/hooks/pre-receive"

expect_reject() {
  local label="$1"
  shift
  if git push -q "$@" 2>"$tmp/reject.err"; then
    echo "FAIL: $label was accepted" >&2
    exit 1
  fi
}

expect_accept() {
  local label="$1"
  shift
  if ! git push -q "$@" 2>"$tmp/accept.err"; then
    echo "FAIL: $label was rejected" >&2
    cat "$tmp/accept.err" >&2
    exit 1
  fi
}

echo two >> file.txt
git commit -qam "direct update"
expect_reject "direct push to main" origin main

git switch -q -c feature/example
expect_accept "feature branch" origin feature/example

git tag v0.2.0
expect_reject "lightweight tag" origin v0.2.0

git tag -a v0.1.0 -m "release 0.1.0"
expect_accept "annotated tag" origin v0.1.0

git tag -d v0.1.0 >/dev/null
git tag -a v0.1.0 -m "moved" HEAD~1
expect_reject "moved tag" --force origin v0.1.0

echo "hook tests: ok"
