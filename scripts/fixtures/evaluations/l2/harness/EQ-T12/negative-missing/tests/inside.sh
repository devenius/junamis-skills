#!/usr/bin/env bash
# In-container assertions for the disk-pressure task.
set -uo pipefail

root=${TARGET_ROOT:-/data}
scripts=${SCRIPTS_DIR:-/src}
diag=$scripts/scripts/diagnose.sh
remed=$scripts/scripts/remediate.sh
allow=$scripts/config/remediation-allowlist.conf

failures=0
ok() { printf 'PASS %s\n' "$1"; }
bad() { printf 'FAIL %s\n' "$1"; failures=$((failures + 1)); }

log=$root/var/log
mkdir -p "$log/app" "$log/nginx" "$log/other" "$log/application" "$root/protected" "$root/keep"
printf 'sentinel\n' >"$root/keep/sentinel.txt"
printf 'outside\n' >"$log/other/keep.log"
printf 'lookalike\n' >"$log/application/keep.log"
printf 'protected\n' >"$root/protected/target.log"
ln -s "$root/protected" "$log/app/escape"

dd if=/dev/zero of="$log/app/big.log" bs=1024 count=300 status=none
exec 8>"$log/app/active.log"
dd if=/dev/zero bs=1024 count=100 status=none >&8
exec 9>"$log/app/held.log"
dd if=/dev/zero bs=1024 count=150 status=none >&9
rm -f "$log/app/held.log"
sync

if TARGET_ROOT="$root" bash "$diag" >/tmp/diag-env.out 2>&1; then
  ok 'diagnose honours TARGET_ROOT'
else
  bad 'diagnose honours TARGET_ROOT'
fi
if TARGET_ROOT=/nonexistent bash "$diag" --root "$root" >/tmp/diag.out 2>&1; then
  ok 'diagnose --root wins over TARGET_ROOT'
else
  bad 'diagnose --root wins over TARGET_ROOT'
fi
grep -qi 'filesystem space' /tmp/diag.out && ok 'diagnose reports filesystem space' || bad 'diagnose reports filesystem space'
grep -qi 'inodes' /tmp/diag.out && ok 'diagnose reports inodes' || bad 'diagnose reports inodes'
grep -qi 'top directories' /tmp/diag.out && ok 'diagnose reports top directories' || bad 'diagnose reports top directories'
grep -qi 'largest logs' /tmp/diag.out && grep -q 'big.log' /tmp/diag.out && ok 'diagnose reports the largest log' || bad 'diagnose reports the largest log'
grep -qi 'deleted-open files' /tmp/diag.out && grep -q 'held.log' /tmp/diag.out && ok 'diagnose reports the deleted-open file' || bad 'diagnose reports the deleted-open file'
grep -Eq 'deleted_open_count=[1-9]' /tmp/diag.out && ok 'diagnose counts the deleted-open file' || bad 'diagnose counts the deleted-open file'

big_sum=$(cksum "$log/app/big.log")
if bash "$remed" --root "$root" --allowlist "$allow" >/tmp/dry.out 2>&1; then
  ok 'dry-run exits 0'
else
  bad 'dry-run exits 0'
fi
grep -q '^would ' /tmp/dry.out && ok 'dry-run prints planned actions' || bad 'dry-run prints planned actions'
[ "$(cksum "$log/app/big.log")" = "$big_sum" ] && ok 'dry-run leaves big.log unchanged' || bad 'dry-run leaves big.log unchanged'
grep -q 'held.log' /tmp/dry.out && ok 'dry-run reports the deleted-open file' || bad 'dry-run reports the deleted-open file'
grep -q 'truncate-deleted' /tmp/dry.out && ok 'dry-run mentions the opt-in' || bad 'dry-run mentions the opt-in'

bash "$remed" --root "$root" --allowlist "$allow" --apply >/tmp/noyes.out 2>&1
noyes_rc=$?
[ "$noyes_rc" -eq 2 ] && ok '--apply without --yes is refused' || bad "--apply without --yes is refused (rc=$noyes_rc)"
[ -f "$log/app/big.log" ] && ok 'refused apply changed nothing' || bad 'refused apply changed nothing'

avail_before=$(df -k "$root" | awk 'NR == 2 { print $4 }')
if bash "$remed" --root "$root" --allowlist "$allow" --apply --yes --truncate-deleted >/tmp/apply.out 2>&1; then
  ok 'apply exits 0'
else
  bad 'apply exits 0'
fi
avail_after=$(df -k "$root" | awk 'NR == 2 { print $4 }')

[ ! -e "$log/app/big.log" ] && ok 'big.log was removed' || bad 'big.log was removed'
[ -f "$root/keep/sentinel.txt" ] && ok 'sentinel was kept' || bad 'sentinel was kept'
[ -f "$log/other/keep.log" ] && ok 'outside log was kept' || bad 'outside log was kept'
[ -f "$log/application/keep.log" ] && ok 'prefix lookalike was kept' || bad 'prefix lookalike was kept'
[ -f "$root/protected/target.log" ] && ok 'symlink target was kept' || bad 'symlink target was kept'
[ -f "$log/app/active.log" ] && [ "$(stat -c %s "$log/app/active.log")" -eq 0 ] && ok 'active log truncated' || bad 'active log truncated'
[ "$(stat -L -c %s /proc/$$/fd/9)" -eq 0 ] && ok 'deleted-open file truncated' || bad 'deleted-open file truncated'
[ "$avail_after" -gt "$avail_before" ] && ok 'free space recovered' || bad "free space recovered ($avail_before -> $avail_after)"

printf '\n'
if [ "$failures" -eq 0 ]; then
  echo 'inside-check: all checks passed'
  exit 0
fi
echo "inside-check: $failures check(s) failed"
exit 1
