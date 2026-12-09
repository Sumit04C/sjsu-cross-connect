#!/usr/bin/env bash
set -euo pipefail

# scripts/run-daily-security-checks.sh
# Runs both secret-scanning scripts in one non-interactive pass (for scheduled/CI runs).

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=== Daily Security Checks ($(date -u '+%Y-%m-%d %H:%M:%S UTC')) ==="
"$SCRIPT_DIR/check-git-secrets.sh" --tracked
"$SCRIPT_DIR/key-watch.sh" --once
echo "=== Daily Security Checks Complete ==="
