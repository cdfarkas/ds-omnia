#!/usr/bin/env bash
# Usage: BASE=<ref> PR_BODY=<text> scripts/changeset-check.sh
# Passes when the diff BASE...HEAD adds a .changeset/*.md or PR_BODY opts out (AGENTS.md, Changeset rule).
set -euo pipefail

added=$(git diff --name-only --diff-filter=A "${BASE:?BASE is required}...HEAD" -- '.changeset/*.md' ':!.changeset/README.md')
if [ -n "$added" ]; then
  echo "Changeset added: $added"
  exit 0
fi

optout=$(grep -m1 -E '^Changeset: none,[[:space:]]*[^[:space:]]' <<<"${PR_BODY:-}" || true)
if [ -n "$optout" ]; then
  echo "Opted out: $optout"
  exit 0
fi

echo "::error title=Missing changeset::This PR adds no .changeset/*.md and its body has no 'Changeset: none, <reason>' line."
cat <<'EOF'
Changeset rule (AGENTS.md): a PR that changes what a consumer gets or is told carries a
.changeset/*.md in the same commit. Stories, tests, ADRs, naming studies, CI, tooling, dev
dependencies and typos need none: write `Changeset: none, <reason>` in the PR body.
Fix: run `pnpm changeset`, or add the opt-out line to the PR body (editing it re-runs this check).
EOF
exit 1
