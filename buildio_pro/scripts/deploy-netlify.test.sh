#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
mkdir -p .data
scratch=$(mktemp -d "$PWD/.data/deploy-test.XXXXXX")
trap 'rm -rf -- "$scratch"' EXIT
export PATH="$scratch:$PATH"
export DEPLOY_TEST_LOG="$scratch/calls"

cat > "$scratch/netlify" <<'EOF'
#!/usr/bin/env bash
printf 'netlify %s %s\n' "${NETLIFY_SITE_ID:-}" "$*" >> "$DEPLOY_TEST_LOG"
EOF

cat > "$scratch/pnpm" <<'EOF'
#!/usr/bin/env bash
printf 'pnpm %s\n' "$*" >> "$DEPLOY_TEST_LOG"
exit "${CONVEX_TEST_EXIT:-0}"
EOF

chmod +x "$scratch/netlify" "$scratch/pnpm"
unset NETLIFY_SITE_ID

check() {
  local expected_status=$1 expected_calls=$2 status=0
  shift 2
  : > "$DEPLOY_TEST_LOG"
  bash scripts/deploy-netlify.sh "$@" >/dev/null 2>&1 || status=$?
  if [[ "$status" != "$expected_status" || $(cat "$DEPLOY_TEST_LOG") != "$expected_calls" ]]; then
    printf 'Unexpected result for %s (exit %s)\n' "$*" "$status" >&2
    cat "$DEPLOY_TEST_LOG" >&2
    exit 1
  fi
}

site_id=10d0ae28-08b8-43c5-a00b-d692b212e0f2
deploy="netlify  deploy --site $site_id --prod --context production --filter poker-planner"
convex="pnpm --filter=@workspace/games-convex-backend exec convex deploy --env-file $PWD/scripts/games-convex-production.env"

check 0 "$deploy" poker-planner
check 0 "$convex"$'\n'"$deploy" poker-planner --with-convex
CONVEX_TEST_EXIT=42 check 42 "$convex" poker-planner --with-convex
check 0 "netlify $site_id build --dry --context production --filter poker-planner" poker-planner --dry-run
check 2 "" web --with-convex
check 0 "" jumpscare --dry-run
check 0 "netlify  deploy --site a73f3571-676c-44cc-8292-93dc8c47bea8 --prod --context production --cwd $PWD/apps/jumpscare --no-build --dir $PWD/apps/jumpscare" jumpscare

printf '%s\n' 'Netlify deploy command checks passed.'
