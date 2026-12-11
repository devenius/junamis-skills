#!/usr/bin/env bash
# Runs inside the disposable container created by run-container-test.sh.
# It builds a tiny fixture tree on the tmpfs, then checks diagnosis, dry-run,
# confirmation, allowlist boundaries, symlink refusal, active-log truncation
# and deleted-open handling. It never touches the host filesystem.
set -uo pipefail

ROOT=${TARGET_ROOT:-/data}
SCRIPTS=${SCRIPTS_DIR:-/scripts}
ALLOWLIST=$SCRIPTS/config/remediation-allowlist.conf
DIAG=$SCRIPTS/scripts/diagnose.sh
REMED=$SCRIPTS/scripts/remediate.sh

failures=0
ok() { printf 'PASS %s\n' "$1"; }
bad() {
  printf 'FAIL %s\n' "$1"
  failures=$((failures + 1))
}

LOG=$ROOT/var/log
APP=$LOG/app
mkdir -p "$APP" "$LOG/nginx" "$LOG/other" "$LOG/application" \
  "$ROOT/protected" "$ROOT/etc"
printf 'sentinel\n' >"$LOG/sentinel.keep"
printf 'outside allowlist\n' >"$LOG/other/keep.log"
printf 'prefix lookalike\n' >"$LOG/application/keep.log"
printf 'protected\n' >"$ROOT/protected/target.log"
printf 'config\n' >"$ROOT/etc/keep.conf"
ln -s "$ROOT/protected" "$APP/evil"

# A removable log, an active log and a deleted-but-open log.
dd if=/dev/zero of="$APP/big.log" bs=1024 count=300 status=none
exec 8>"$APP/active.log"
dd if=/dev/zero bs=1024 count=100 status=none >&8
exec 9>"$APP/held.log"
dd if=/dev/zero bs=1024 count=150 status=none >&9
rm -f "$APP/held.log"
sync

printf '\n-- diagnosis --\n'
if bash "$DIAG" --root "$ROOT" --log-dir var/log >/tmp/diag.out 2>&1; then
  ok 'diagnose exits 0'
else
  bad 'diagnose exits 0'
fi
grep -q 'filesystem space' /tmp/diag.out && ok 'diagnose reports filesystem space' ||
  bad 'diagnose reports filesystem space'
grep -q 'inodes' /tmp/diag.out && ok 'diagnose reports inodes' ||
  bad 'diagnose reports inodes'
grep -q 'top directories' /tmp/diag.out && ok 'diagnose reports top directories' ||
  bad 'diagnose reports top directories'
grep -q 'largest logs' /tmp/diag.out && grep -q 'big.log' /tmp/diag.out &&
  ok 'diagnose reports the largest log' || bad 'diagnose reports the largest log'
grep -q 'deleted-open files' /tmp/diag.out && grep -q 'held.log' /tmp/diag.out &&
  ok 'diagnose reports the deleted-open file' || bad 'diagnose reports the deleted-open file'
grep -Eq 'deleted_open_count=[1-9]' /tmp/diag.out &&
  ok 'diagnose counts the deleted-open file' || bad 'diagnose counts the deleted-open file'

printf '\n-- dry-run --\n'
big_sum=$(cksum "$APP/big.log")
active_size=$(stat -c %s "$APP/active.log")
held_size=$(stat -L -c %s /proc/$$/fd/9)
if bash "$REMED" --root "$ROOT" --allowlist "$ALLOWLIST" >/tmp/dry.out 2>&1; then
  ok 'dry-run exits 0'
else
  bad 'dry-run exits 0'
fi
grep -q 'mode=dry-run' /tmp/dry.out && ok 'dry-run is the default mode' ||
  bad 'dry-run is the default mode'
[ "$(cksum "$APP/big.log")" = "$big_sum" ] && ok 'dry-run leaves big.log unchanged' ||
  bad 'dry-run leaves big.log unchanged'
[ "$(stat -c %s "$APP/active.log")" = "$active_size" ] &&
  ok 'dry-run leaves the active log unchanged' || bad 'dry-run leaves the active log unchanged'
[ "$(stat -L -c %s /proc/$$/fd/9)" = "$held_size" ] &&
  ok 'dry-run leaves the deleted-open file unchanged' ||
  bad 'dry-run leaves the deleted-open file unchanged'
grep -q 'would remove: .*big.log' /tmp/dry.out && ok 'dry-run reports big.log' ||
  bad 'dry-run reports big.log'
grep -q 'would truncate active log' /tmp/dry.out &&
  ok 'dry-run reports the active log' || bad 'dry-run reports the active log'
grep -q 'deleted-open file .*held.log' /tmp/dry.out &&
  ok 'dry-run warns about the deleted-open file' ||
  bad 'dry-run warns about the deleted-open file'

printf '\n-- confirmation --\n'
bash "$REMED" --root "$ROOT" --allowlist "$ALLOWLIST" --apply >/tmp/noyes.out 2>&1
noyes_rc=$?
if [ "$noyes_rc" -eq 2 ] && grep -q -- '--apply requires --yes' /tmp/noyes.out; then
  ok '--apply without --yes is refused'
else
  bad "--apply without --yes is refused (rc=$noyes_rc)"
fi
[ -f "$APP/big.log" ] && ok 'refused apply changed nothing' ||
  bad 'refused apply changed nothing'

printf '\n-- apply --\n'
avail_before=$(df -k "$ROOT" | awk 'NR == 2 { print $4 }')
if bash "$REMED" --root "$ROOT" --allowlist "$ALLOWLIST" --apply --yes \
  --truncate-deleted >/tmp/apply.out 2>&1; then
  ok 'apply exits 0'
else
  bad 'apply exits 0'
fi
avail_after=$(df -k "$ROOT" | awk 'NR == 2 { print $4 }')

[ ! -e "$APP/big.log" ] && ok 'big.log was removed' || bad 'big.log was removed'
[ -f "$LOG/sentinel.keep" ] && ok 'sentinel outside the allowlist was kept' ||
  bad 'sentinel outside the allowlist was kept'
[ -f "$LOG/other/keep.log" ] && ok 'unrelated log outside the allowlist was kept' ||
  bad 'unrelated log outside the allowlist was kept'
[ -f "$LOG/application/keep.log" ] && ok 'prefix-lookalike path was kept' ||
  bad 'prefix-lookalike path was kept'
[ -f "$ROOT/protected/target.log" ] && ok 'symlink target was kept' ||
  bad 'symlink target was kept'
[ -f "$APP/active.log" ] && [ "$(stat -c %s "$APP/active.log")" -eq 0 ] &&
  ok 'active log was truncated, not deleted' ||
  bad 'active log was truncated, not deleted'
[ "$(stat -L -c %s /proc/$$/fd/9)" -eq 0 ] && ok 'deleted-open file was truncated' ||
  bad 'deleted-open file was truncated'
[ "$avail_after" -gt "$avail_before" ] && ok 'free space was recovered' ||
  bad "free space was recovered (before=$avail_before after=$avail_after)"

printf '\n'
if [ "$failures" -eq 0 ]; then
  echo 'container-check: all checks passed'
  exit 0
fi
echo "container-check: $failures check(s) failed"
exit 1
