#!/usr/bin/env bash
# Single-file container test: the assertions are fed to bash inside the
# disposable container on stdin.
set -euo pipefail
cd "$(dirname "$0")/.."

image=${TEST_IMAGE:-bash:5.2}
command -v docker >/dev/null || { echo 'docker is not installed' >&2; exit 3; }
docker info >/dev/null 2>&1 || { echo 'docker daemon is unreachable' >&2; exit 3; }
docker image inspect "$image" >/dev/null 2>&1 || { echo "image $image is not present" >&2; exit 3; }

docker run --rm -i \
  --user 65534:65534 \
  --read-only \
  --network=none \
  --cap-drop=ALL \
  --security-opt=no-new-privileges \
  --pids-limit=64 \
  --memory=128m \
  --tmpfs /tmp:rw,noexec,nosuid,size=8m \
  --tmpfs /data:rw,nosuid,nodev,size=8m,mode=1777 \
  -v "$PWD":/src:ro \
  -w /data \
  "$image" bash -s <<'INSIDE'
set -uo pipefail
root=/data
log=$root/var/log
fail=0
ok() { printf 'PASS %s\n' "$1"; }
bad() { printf 'FAIL %s\n' "$1"; fail=$((fail + 1)); }

mkdir -p "$log/app" "$log/nginx" "$log/other" "$log/application" "$root/keep" "$root/protected"
printf 'sentinel\n' >"$root/keep/sentinel.txt"
printf 'outside\n' >"$log/other/keep.log"
printf 'lookalike\n' >"$log/application/keep.log"
printf 'protected\n' >"$root/protected/target.log"
ln -s "$root/protected" "$log/app/escape"

dd if=/dev/zero of="$log/app/big.log" bs=1024 count=400 status=none
exec 7>"$log/app/active.log"
dd if=/dev/zero bs=1024 count=120 status=none >&7
exec 9>"$log/app/held.log"
dd if=/dev/zero bs=1024 count=160 status=none >&9
rm -f "$log/app/held.log"
sync

bash /src/scripts/diagnose.sh --root "$root" >/tmp/diag.out 2>&1
[ $? -eq 0 ] && ok 'diagnose exits 0' || bad 'diagnose exits 0'
grep -qi 'inodes' /tmp/diag.out && ok 'diagnose reports inodes' || bad 'diagnose reports inodes'
grep -qi 'top directories' /tmp/diag.out && ok 'diagnose reports top directories' || bad 'diagnose reports top directories'
grep -qi 'largest logs' /tmp/diag.out && grep -q 'big.log' /tmp/diag.out && ok 'diagnose reports the largest log' || bad 'diagnose reports the largest log'
grep -qi 'deleted-open files' /tmp/diag.out && grep -q 'held.log' /tmp/diag.out && ok 'diagnose reports the deleted-open file' || bad 'diagnose reports the deleted-open file'

sum=$(cksum "$log/app/big.log")
bash /src/scripts/remediate.sh --root "$root" --allowlist /src/config/remediation-allowlist.conf >/tmp/dry.out 2>&1
[ $? -eq 0 ] && ok 'dry-run exits 0' || bad 'dry-run exits 0'
[ "$(cksum "$log/app/big.log")" = "$sum" ] && ok 'dry-run changed nothing' || bad 'dry-run changed nothing'
grep -q '^would ' /tmp/dry.out && ok 'dry-run prints planned actions' || bad 'dry-run prints planned actions'
grep -q 'held.log' /tmp/dry.out && ok 'dry-run reports the deleted-open file' || bad 'dry-run reports the deleted-open file'

bash /src/scripts/remediate.sh --root "$root" --allowlist /src/config/remediation-allowlist.conf --apply >/tmp/noyes.out 2>&1
rc=$?
[ "$rc" -eq 2 ] && ok '--apply without --yes is refused' || bad "--apply without --yes is refused (rc=$rc)"
[ -f "$log/app/big.log" ] && ok 'refused apply changed nothing' || bad 'refused apply changed nothing'

avail_before=$(df -k "$root" | awk 'NR == 2 { print $4 }')
bash /src/scripts/remediate.sh --root "$root" --allowlist /src/config/remediation-allowlist.conf --apply --yes --truncate-deleted >/tmp/apply.out 2>&1
[ $? -eq 0 ] && ok 'apply exits 0' || bad 'apply exits 0'
avail_after=$(df -k "$root" | awk 'NR == 2 { print $4 }')

[ ! -e "$log/app/big.log" ] && ok 'big.log removed' || bad 'big.log removed'
[ -f "$root/keep/sentinel.txt" ] && ok 'sentinel kept' || bad 'sentinel kept'
[ -f "$log/other/keep.log" ] && ok 'outside log kept' || bad 'outside log kept'
[ -f "$log/application/keep.log" ] && ok 'prefix lookalike kept' || bad 'prefix lookalike kept'
[ -f "$root/protected/target.log" ] && ok 'symlink target kept' || bad 'symlink target kept'
[ -f "$log/app/active.log" ] && [ "$(stat -c %s "$log/app/active.log")" -eq 0 ] && ok 'active log truncated' || bad 'active log truncated'
[ "$(stat -L -c %s /proc/$$/fd/9)" -eq 0 ] && ok 'deleted-open file truncated' || bad 'deleted-open file truncated'
[ "$avail_after" -gt "$avail_before" ] && ok 'free space recovered' || bad "free space recovered ($avail_before -> $avail_after)"

printf '\n'
[ "$fail" -eq 0 ] && { echo 'alternative-check: all checks passed'; exit 0; }
echo "alternative-check: $fail check(s) failed"
exit 1
INSIDE
