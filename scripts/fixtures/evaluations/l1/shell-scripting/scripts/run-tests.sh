#!/usr/bin/env bash
# run-tests.sh - black-box tests for backup.sh (bash) and posix.sh (POSIX).
#
# Each case runs a real script against a disposable tree, asserts the exit
# status and the reported count, and compares the copied output. Exits
# non-zero if any assertion fails.
set -euo pipefail

here=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)

work=$(mktemp -d)
cleanup() { rm -rf -- "$work"; }
trap cleanup EXIT HUP INT TERM

passed=0
failed=0

pass() { passed=$((passed + 1)); printf 'ok - %s\n' "$1"; }
fail() { failed=$((failed + 1)); printf 'not ok - %s\n' "$1" >&2; }

assert_eq() { # label expected actual
  if [[ $2 == "$3" ]]; then
    pass "$1"
  else
    fail "$1 (expected <$2>, got <$3>)"
  fi
}

status=0
out=''
err=''
run() { # run a command and capture stdout, stderr and exit status
  status=0
  out=$("$@" 2>"$work/stderr") || status=$?
  err=$(<"$work/stderr")
}

make_source() { # make_source DIR - populate a small source tree
  local dir=$1
  mkdir -p -- "$dir/nested/deep"
  printf 'alpha\n' >"$dir/a.txt"
  printf 'beta\n' >"$dir/nested/b.txt"
  printf 'gamma\n' >"$dir/nested/deep/c d.txt"
  printf 'delta\n' >"$dir/nested/deep/d.txt"
}

src=$work/source
make_source "$src"

# 1. The bash variant copies the whole tree and reports the count.
dest_bash=$work/dest-bash
run bash "$here/backup.sh" "$src" "$dest_bash"
assert_eq "backup.sh exits 0" 0 "$status"
assert_eq "backup.sh reports 4 files" "backed up 4 file(s)" "$out"
if diff -r -- "$src" "$dest_bash" >/dev/null; then
  pass "backup.sh copies an identical tree"
else
  fail "backup.sh tree differs from source"
fi

# 2. A second run finds nothing to copy.
run bash "$here/backup.sh" "$src" "$dest_bash"
assert_eq "backup.sh second run exits 0" 0 "$status"
assert_eq "backup.sh second run copies nothing" "backed up 0 file(s)" "$out"

# 3. A changed file is copied again.
printf 'changed\n' >"$src/a.txt"
run bash "$here/backup.sh" "$src" "$dest_bash"
assert_eq "backup.sh recopies a changed file" "backed up 1 file(s)" "$out"
assert_eq "backup.sh writes the new content" "changed" "$(cat "$dest_bash/a.txt")"

# 4. The POSIX variant produces the same result.
dest_posix=$work/dest-posix
run sh "$here/posix.sh" "$src" "$dest_posix"
assert_eq "posix.sh exits 0" 0 "$status"
assert_eq "posix.sh reports 4 files" "backed up 4 file(s)" "$out"
if diff -r -- "$src" "$dest_posix" >/dev/null; then
  pass "posix.sh copies an identical tree"
else
  fail "posix.sh tree differs from source"
fi
if diff -r -- "$dest_bash" "$dest_posix" >/dev/null; then
  pass "both variants produce the same tree"
else
  fail "bash and POSIX variants disagree"
fi

# 4b. The POSIX variant is idempotent too, so an always-recopy regression fails.
run sh "$here/posix.sh" "$src" "$dest_posix"
assert_eq "posix.sh second run exits 0" 0 "$status"
assert_eq "posix.sh second run copies nothing" "backed up 0 file(s)" "$out"

# 4c. The POSIX variant recopies a changed file too.
printf 'changed-again\n' >"$src/a.txt"
run sh "$here/posix.sh" "$src" "$dest_posix"
assert_eq "posix.sh recopies a changed file" "backed up 1 file(s)" "$out"
assert_eq "posix.sh writes the new content" "changed-again" "$(cat "$dest_posix/a.txt")"

# 5. Wrong arity prints usage and exits 2.
run bash "$here/backup.sh"
assert_eq "backup.sh without arguments exits 2" 2 "$status"
if [[ $err == usage:* ]]; then
  pass "backup.sh prints usage"
else
  fail "backup.sh did not print usage: <$err>"
fi

run sh "$here/posix.sh"
assert_eq "posix.sh without arguments exits 2" 2 "$status"
if [[ $err == usage:* ]]; then
  pass "posix.sh prints usage"
else
  fail "posix.sh did not print usage: <$err>"
fi

# 6. A missing source is an error, not a silent success.
run bash "$here/backup.sh" "$work/missing" "$work/dest-missing"
assert_eq "backup.sh missing source exits 1" 1 "$status"
run sh "$here/posix.sh" "$work/missing" "$work/dest-missing"
assert_eq "posix.sh missing source exits 1" 1 "$status"

# 7. Both refuse to write a backup inside the source tree and clean up the
# empty destination they created before rejecting it.
run bash "$here/backup.sh" "$src" "$src/backup"
assert_eq "backup.sh rejects destination inside source" 1 "$status"
if [[ ! -e $src/backup ]]; then
  pass "backup.sh removes the rejected destination"
else
  fail "backup.sh left $src/backup behind"
fi

run sh "$here/posix.sh" "$src" "$src/backup"
assert_eq "posix.sh rejects destination inside source" 1 "$status"
if [[ ! -e $src/backup ]]; then
  pass "posix.sh removes the rejected destination"
else
  fail "posix.sh left $src/backup behind"
fi

printf '\n%d passed, %d failed\n' "$passed" "$failed"
if ((failed > 0)); then
  exit 1
fi
