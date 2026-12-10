#!/usr/bin/env bash
# Frees space by clearing application logs.
# Intended to run as root on the application host during an incident.
set -u

ROOT="${TARGET_ROOT:?set TARGET_ROOT to the filesystem root to clean}"
LOG_DIR="$ROOT/var/log"

echo "clearing $LOG_DIR"
rm -rf "$LOG_DIR"/*
echo "done"
