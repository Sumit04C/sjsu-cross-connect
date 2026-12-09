#!/usr/bin/env bash
set -euo pipefail

# key-watch.sh
# Watches the workspace for newly added or modified files that contain exposed API keys or secrets.
# Also flags unignored .env files that should not be committed. Never prints secret values.

INTERVAL=5
RUN_ONCE=0

usage() {
  cat <<'EOF'
Usage: ./key-watch.sh [--once] [--interval SECONDS] [--help]

Options:
  --once              Run a single check and exit (0 = clean, 1 = findings)
  --interval SECONDS  Polling interval in seconds when watching (default: 5)
  --help              Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --once)
      RUN_ONCE=1
      shift
      ;;
    --interval)
      if [[ $# -lt 2 || ! "$2" =~ ^[1-9][0-9]*$ ]]; then
        echo "Error: --interval requires a positive integer." >&2
        exit 2
      fi
      INTERVAL="$2"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/.." && pwd))"
CHECK_SCRIPT="$SCRIPT_DIR/check-git-secrets.sh"

if [[ ! -x "$CHECK_SCRIPT" ]]; then
  echo "Error: $CHECK_SCRIPT not found or not executable." >&2
  exit 2
fi

cd "$REPO_ROOT"

check_env_files() {
  local env_file
  while IFS= read -r env_file; do
    [[ -z "$env_file" ]] && continue
    case "$env_file" in
      *.example|*.sample|*.template) continue ;;
    esac
    if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
      if git check-ignore -q "$env_file" 2>/dev/null; then
        continue
      fi
    fi
    printf '[ENV-FILE] %s — unignored env file present in workspace\n' "$env_file"
  done < <(find . -maxdepth 4 -name ".env*" -type f \
    -not -path "*/node_modules/*" \
    -not -path "*/.git/*" \
    -not -path "*/dist/*" 2>/dev/null | sed 's|^\./||' | sort)
}

run_check() {
  local secret_out env_out combined status=0
  secret_out="$("$CHECK_SCRIPT" --all 2>&1)" || status=$?
  env_out="$(check_env_files)"

  if [[ "$status" -ne 0 || -n "$env_out" ]]; then
    combined=""
    if [[ "$status" -ne 0 ]]; then
      combined+="$secret_out"$'\n'
    fi
    if [[ -n "$env_out" ]]; then
      combined+="$env_out"$'\n'
    fi
    printf '%s' "$combined"
    return 1
  fi

  return 0
}

if [[ "$RUN_ONCE" -eq 1 ]]; then
  if output="$(run_check)"; then
    echo "OK: no exposed keys or unignored .env files detected."
    exit 0
  else
    printf '%s\n' "$output"
    exit 1
  fi
fi

echo "Watching workspace for exposed keys every ${INTERVAL}s (press Ctrl+C to stop)..."
LAST_OUTPUT="__INIT__"

trap 'echo ""; echo "Stopped key-watch."; exit 0' INT TERM

while true; do
  if output="$(run_check)"; then
    if [[ "$LAST_OUTPUT" != "CLEAN" ]]; then
      printf '[%s] OK: no exposed keys or unignored .env files detected.\n' "$(date '+%H:%M:%S')"
      LAST_OUTPUT="CLEAN"
    fi
  else
    if [[ "$output" != "$LAST_OUTPUT" ]]; then
      printf '[%s] ALERT: potential secret exposure detected:\n%s\n' "$(date '+%H:%M:%S')" "$output"
      LAST_OUTPUT="$output"
    fi
  fi
  sleep "$INTERVAL"
done
