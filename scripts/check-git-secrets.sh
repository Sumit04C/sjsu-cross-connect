#!/usr/bin/env bash
set -euo pipefail

# check-git-secrets.sh
# Scans tracked files, staged changes, or git history for accidental hardcoded secrets.
# Reports file paths, line numbers, and rule names without printing secret values.

MODE="tracked"
SELF_NAME="$(basename "$0")"

usage() {
  cat <<'EOF'
Usage: ./check-git-secrets.sh [--tracked | --staged | --all | --history | --help]

Modes:
  --tracked   Scan all git-tracked files in the working tree (default)
  --staged    Scan only currently staged changes (good for pre-commit checks)
  --all       Scan all non-ignored files in the workspace (tracked + untracked)
  --history   Scan commit diffs across git history
  --help      Show this help message

Exit codes:
  0  No potential secrets found
  1  One or more potential secrets found
  2  Invalid arguments or not a git repository
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --tracked) MODE="tracked"; shift ;;
    --staged)  MODE="staged";  shift ;;
    --all)     MODE="all";     shift ;;
    --history) MODE="history"; shift ;;
    -h|--help) usage; exit 0 ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Error: must be run inside a git repository." >&2
  exit 2
fi

REPO_ROOT="$(git rev-parse --show-toplevel)"
cd "$REPO_ROOT"

# Format: "Rule Name|Extended Regex"
PATTERNS=(
  "OpenAI API key|sk-(proj-|svcacct-)?[A-Za-z0-9_-]{20,}"
  "Clerk secret key|sk_(live|test)_[A-Za-z0-9]{20,}"
  "GitHub token|(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}"
  "AWS access key|AKIA[0-9A-Z]{16}"
  "Private key block|-----BEGIN (RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----"
  "Database URL with password|postgres(ql)?://[^:/@[:space:]]+:[^@[:space:]\"']{4,}@[^[:space:]\"']+"
  "Hardcoded API key or secret|(OPENAI_API_KEY|CLERK_SECRET_KEY|SESSION_SECRET|DATABASE_URL|API_KEY|SECRET_KEY)[[:space:]]*[:=][[:space:]]*[\"'][A-Za-z0-9_./+:@-]{16,}[\"']"
)

is_excluded_path() {
  local path="$1"
  case "$path" in
    "$SELF_NAME"|key-watch.sh|*/check-git-secrets.sh|*/key-watch.sh) return 0 ;;
    node_modules/*|*/node_modules/*|.git/*|dist/*|*/dist/*|build/*|*/build/*) return 0 ;;
    pnpm-lock.yaml|package-lock.json|yarn.lock|*.png|*.jpg|*.jpeg|*.gif|*.webp|*.pdf|*.pptx|*.docx|*.ico|*.woff2) return 0 ;;
  esac
  return 1
}

is_placeholder_line() {
  local line="$1"
  if printf '%s' "$line" | grep -Eqi '(process\.env|import\.meta\.env|your[_-]?key|example|placeholder|changeme|dummy|redacted|\$\{[A-Z0-9_]+\}|<[^>]+>)'; then
    return 0
  fi
  return 1
}

FINDINGS=0

scan_file() {
  local file="$1"
  [[ -f "$file" ]] || return 0
  is_excluded_path "$file" && return 0

  # Skip binary files
  if ! grep -Iq . "$file" 2>/dev/null; then
    return 0
  fi

  local entry rule regex match line_num line_text
  for entry in "${PATTERNS[@]}"; do
    rule="${entry%%|*}"
    regex="${entry#*|}"
    while IFS= read -r match; do
      [[ -z "$match" ]] && continue
      line_num="${match%%:*}"
      line_text="${match#*:}"
      if is_placeholder_line "$line_text"; then
        continue
      fi
      printf '[SECRET] %s:%s — matched "%s" (value hidden)\n' "$file" "$line_num" "$rule"
      FINDINGS=$((FINDINGS + 1))
    done < <(grep -nE "$regex" "$file" 2>/dev/null || true)
  done
}

scan_diff_stream() {
  local label="$1"
  local current_file=""
  local line_no=0
  local line entry rule regex

  while IFS= read -r line; do
    if [[ "$line" == "+++ b/"* ]]; then
      current_file="${line#+++ b/}"
      line_no=0
      continue
    fi
    if [[ "$line" =~ ^@@\ -[0-9]+(,[0-9]+)?\ \+([0-9]+) ]]; then
      line_no="${BASH_REMATCH[2]}"
      continue
    fi
    if [[ "$line" == "+"* && "$line" != "+++"* ]]; then
      local content="${line#+}"
      if [[ -n "$current_file" ]] && ! is_excluded_path "$current_file" && ! is_placeholder_line "$content"; then
        for entry in "${PATTERNS[@]}"; do
          rule="${entry%%|*}"
          regex="${entry#*|}"
          if printf '%s\n' "$content" | grep -Eq "$regex"; then
            printf '[SECRET] (%s) %s:%s — matched "%s" (value hidden)\n' "$label" "$current_file" "$line_no" "$rule"
            FINDINGS=$((FINDINGS + 1))
          fi
        done
      fi
      line_no=$((line_no + 1))
    elif [[ "$line" != "-"* && "$line" != "\\"* ]]; then
      line_no=$((line_no + 1))
    fi
  done
}

case "$MODE" in
  tracked)
    echo "Scanning git-tracked files for secrets..."
    while IFS= read -r -d '' file; do
      scan_file "$file"
    done < <(git ls-files -z)
    ;;
  all)
    echo "Scanning all non-ignored workspace files for secrets..."
    while IFS= read -r -d '' file; do
      scan_file "$file"
    done < <(git ls-files -z --cached --others --exclude-standard)
    ;;
  staged)
    echo "Scanning staged git changes for secrets..."
    scan_diff_stream "staged" < <(git diff --cached --unified=0 --no-color)
    ;;
  history)
    echo "Scanning git commit history for secrets..."
    scan_diff_stream "history" < <(git log -p --unified=0 --no-color)
    ;;
esac

if [[ "$FINDINGS" -gt 0 ]]; then
  echo "Found $FINDINGS potential secret(s). Move them to Replit Secrets and rotate exposed keys."
  exit 1
fi

echo "OK: no potential secrets detected ($MODE scan)."
exit 0
