#!/bin/sh
set -eu
db=$(mktemp)
trap 'rm -f "$db"' EXIT
sqlite3 "$db" < schema.sql
sqlite3 "$db" < valid.sql
if sqlite3 "$db" < invalid.sql 2>/dev/null; then
  echo "expected the duplicate email to be rejected" >&2
  exit 1
fi
plan=$(sqlite3 "$db" "EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 1 AND status = 'open';")
echo "$plan" | grep -q "idx_orders_customer_status" || { echo "index not used: $plan" >&2; exit 1; }
[ "$(sqlite3 "$db" 'PRAGMA integrity_check;')" = "ok" ]
echo "sqlite-design checks passed"
