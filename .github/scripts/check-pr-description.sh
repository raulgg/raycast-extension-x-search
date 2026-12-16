#!/usr/bin/env bash
# Checks that a pull request description follows the pull request template.
# Usage: PR_DESCRIPTION="..." check-pr-description.sh <path to pull_request_template.md>
# The required headings and the placeholder comments come from the template.
set -euo pipefail

template_file="${1-}"
if [ -z "$template_file" ] || [ ! -r "$template_file" ] || [ -d "$template_file" ]; then
  echo "::error title=Pull request description::Cannot read the template file \"$template_file\"."
  exit 1
fi

# Descriptions edited on github.com use CRLF line endings.
# Trailing spaces and tabs on a heading still match. A "## " line inside a
# fenced code block is not a heading: fences follow CommonMark (0-3 leading
# spaces, a run of 3 or more backticks or tildes, and a closing run at least
# as long made of the same character). A backtick fence's info string cannot
# contain a backtick.
description="$(printf '%s\n' "${PR_DESCRIPTION:-}" | tr -d '\r' | awk '
  function fence_open_len(line,    i, ch, n, rest) {
    i = 1
    while (i <= 3 && i <= length(line) && substr(line, i, 1) == " ") {
      i++
    }
    if (i > length(line)) {
      return 0
    }
    ch = substr(line, i, 1)
    if (ch != "`" && ch != "~") {
      return 0
    }
    n = 0
    while (i <= length(line) && substr(line, i, 1) == ch) {
      n++
      i++
    }
    if (n < 3) {
      return 0
    }
    rest = substr(line, i)
    if (ch == "`" && index(rest, "`") > 0) {
      return 0
    }
    fence_ch = ch
    return n
  }

  function fence_closes(line, ch, need,    i, n, rest) {
    i = 1
    while (i <= 3 && i <= length(line) && substr(line, i, 1) == " ") {
      i++
    }
    if (i > length(line) || substr(line, i, 1) != ch) {
      return 0
    }
    n = 0
    while (i <= length(line) && substr(line, i, 1) == ch) {
      n++
      i++
    }
    if (n < need) {
      return 0
    }
    rest = substr(line, i)
    if (rest ~ /[^ \t]/) {
      return 0
    }
    return 1
  }

  BEGIN { fence_len = 0 }
  {
    if (fence_len > 0) {
      closes = fence_closes($0, fence_ch, fence_len)
      sub(/[ \t]+$/, "")
      if ($0 ~ /^## /) {
        printf " %s\n", $0
      } else {
        print
      }
      if (closes) {
        fence_len = 0
      }
      next
    }
    open_len = fence_open_len($0)
    if (open_len >= 3) {
      fence_len = open_len
      sub(/[ \t]+$/, "")
      print
      next
    }
    sub(/[ \t]+$/, "")
    print
  }
')"
problem_count=0

report_problem() {
  echo "::error title=Pull request description::$1"
  problem_count=$((problem_count + 1))
}

description_has_heading() {
  # A "## " line inside a fence was indented during normalization, so it does not count.
  printf '%s\n' "$description" | awk -v heading="$1" '
    {
      line = $0
      sub(/[ \t]+$/, "", line)
      if (line == heading) {
        found = 1
      }
    }
    END { exit (found ? 0 : 1) }
  '
}

print_section_lines() {
  # Prints the lines under the heading "$1", up to the next "## " heading.
  # A "## " line inside a fence was indented during normalization, so it does not match.
  printf '%s\n' "$description" | awk -v heading="$1" '
    {
      line = $0
      sub(/[ \t]+$/, "", line)
      if (line ~ /^## /) {
        is_in_section = (line == heading)
        next
      }
      if (is_in_section) {
        print
      }
    }
  '
}

while IFS= read -r heading; do
  if ! description_has_heading "$heading"; then
    report_problem "Add the \"$heading\" section from $template_file."
    continue
  fi
  if ! print_section_lines "$heading" | grep -q '[^[:space:]]'; then
    report_problem "Add text under the \"$heading\" section."
  fi
done < <(awk '/^## / { sub(/[ \t]+$/, ""); print }' "$template_file")

if ! print_section_lines "## Verification" | grep -qE '^[[:space:]]*- \[[ xX]\] [[:space:]]*[^[:space:]]'; then
  report_problem "List at least one checklist item (- [ ] or - [x]) under \"## Verification\"."
fi

while IFS= read -r comment; do
  if printf '%s\n' "$description" | grep -qF -- "$comment"; then
    report_problem "Replace or remove the template comment: $comment"
  fi
done < <(grep -oE '<!--.*-->' "$template_file")

if [ "$problem_count" -gt 0 ]; then
  echo "The description has $problem_count problem(s). Edit it to follow $template_file."
  exit 1
fi

echo "The description follows $template_file."
