#!/bin/sh
# Exercise the push policy in a disposable bare repository.
set -eu
cd "$(dirname "$0")/../.."

tmp=$(mktemp -d "${TMPDIR:-/tmp}/acme-policy.XXXXXX")
trap 'rm -rf "$tmp"' EXIT

GIT_AUTHOR_NAME="Fixture Bot"; GIT_AUTHOR_EMAIL="fixture@example.test"
GIT_COMMITTER_NAME="Fixture Bot"; GIT_COMMITTER_EMAIL="fixture@example.test"
export GIT_AUTHOR_NAME GIT_AUTHOR_EMAIL GIT_COMMITTER_NAME GIT_COMMITTER_EMAIL

git init -q --bare "$tmp/remote.git"
git init -q -b main "$tmp/work"
cd "$tmp/work"
echo one > file.txt
git add file.txt
git commit -q -m initial
git remote add origin "$tmp/remote.git"
git push -q origin main
install -m 0755 "$OLDPWD/hooks/pre-receive" "$tmp/remote.git/hooks/pre-receive"

must_reject() {
  label=$1
  shift
  if git push -q "$@" 2>"$tmp/err"; then
    echo "FAIL: $label was accepted" >&2
    exit 1
  fi
}

must_accept() {
  label=$1
  shift
  if ! git push -q "$@" 2>"$tmp/err"; then
    echo "FAIL: $label was rejected" >&2
    cat "$tmp/err" >&2
    exit 1
  fi
}

echo two >> file.txt
git commit -qam direct
must_reject "main push" origin main

git switch -q -c feature/example
must_accept "feature branch" origin feature/example

git tag v0.2.0
must_reject "lightweight tag" origin v0.2.0

git tag -a v0.1.0 -m release
must_accept "annotated tag" origin v0.1.0

git tag -d v0.1.0 >/dev/null
git tag -a v0.1.0 -m moved HEAD~1
must_reject "moved tag" --force origin v0.1.0

echo "hook tests: ok"
