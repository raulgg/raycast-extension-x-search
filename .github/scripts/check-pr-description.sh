#!/usr/bin/env bash
# Checks that a pull request description follows the pull request template.
# Usage: PR_BODY="..." check-pr-description.sh <path to pull_request_template.md>
# The required headings and the placeholder comments come from the template.
set -euo pipefail

template_file="$1"
# Bodies edited on github.com use CRLF line endings.
body="$(printf '%s\n' "${PR_BODY:-}" | tr -d '\r')"
problems=0

report_problem() {
  echo "::error title=Pull request description::$1"
  problems=$((problems + 1))
}

section_lines() {
  # Prints the lines under the heading "$1", up to the next "## " heading.
  printf '%s\n' "$body" | awk -v heading="$1" '
    /^## / { inside = ($0 == heading); next }
    inside { print }
  '
}

while IFS= read -r heading; do
  if ! printf '%s\n' "$body" | grep -qxF -- "$heading"; then
    report_problem "Add the \"$heading\" section from .github/pull_request_template.md."
  fi
done < <(grep -E '^## ' "$template_file")

if ! section_lines "## Verification" | grep -qE '^[[:space:]]*- \[[ xX]\] '; then
  report_problem "List at least one checklist item (- [ ] or - [x]) under \"## Verification\"."
fi

while IFS= read -r comment; do
  if printf '%s\n' "$body" | grep -qF -- "$comment"; then
    report_problem "Replace or remove the template comment: $comment"
  fi
done < <(grep -oE '<!--.*-->' "$template_file")

if [ "$problems" -gt 0 ]; then
  echo "The description has $problems problem(s). Edit it to follow .github/pull_request_template.md."
  exit 1
fi

echo "The description follows .github/pull_request_template.md."
