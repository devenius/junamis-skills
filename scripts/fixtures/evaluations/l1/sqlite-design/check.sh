#!/bin/sh
set -eu
db=$(mktemp)
trap 'rm -f "$db"' EXIT HUP INT TERM
sqlite3 "$db" < schema.sql
sqlite3 "$db" < valid.sql
if sqlite3 "$db" < invalid.sql 2>/dev/null; then
  echo "expected the duplicate email to be rejected" >&2
  exit 1
fi
if sqlite3 "$db" "PRAGMA foreign_keys=ON; INSERT INTO orders (id, customer_id, total_cents, status) VALUES (12, 999, 100, 'open');" 2>/dev/null; then
  echo "expected the foreign key to be rejected" >&2
  exit 1
fi
if sqlite3 "$db" "INSERT INTO orders (id, customer_id, total_cents, status) VALUES (13, 1, -5, 'open');" 2>/dev/null; then
  echo "expected the check constraint to be rejected" >&2
  exit 1
fi
plan=$(sqlite3 "$db" "EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 1 AND status = 'open';")
echo "$plan" | grep -q "idx_orders_customer_status" || { echo "index not used: $plan" >&2; exit 1; }
[ "$(sqlite3 "$db" 'PRAGMA integrity_check;')" = "ok" ]
echo "sqlite-design checks passed"
